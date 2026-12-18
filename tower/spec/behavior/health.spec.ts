import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FastifyInstance } from 'fastify'
import buildApp from '../../src/lib/build-app.js'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import {
  createReadinessCheck,
  READINESS_CHECK_TIMEOUT_MS,
  selectOneCheck,
  tableReadCheck,
  type DependencyCheck,
  type SqlClient,
  type WithClient,
} from '../../src/lib/readiness.js'

// Behavior tier for tower's health routes (telemetry.md, I-0051): `/_health`
// says the process serves HTTP; `/_ready` answers 503 naming each dependency
// check that failed or did not answer within its bound. The bound is judged
// on a fake clock (I-0114), so host load cannot move it.

const BOUND_MS = 50
// Longer than the 1000 ms of slack the old wall-clock assertion allowed past
// BOUND_MS, so a check that holds the event loop this long stands in for the
// host load I-0114 saw.
const LOAD_MS = BOUND_MS + 1050

const passes: DependencyCheck = async () => {}
const rejects: DependencyCheck = async () => { throw new Error('connection refused') }
const neverSettles: DependencyCheck = () => new Promise(() => {})

// Holds the event loop for LOAD_MS of real time, then passes.
// performance.now() is never faked, so the busy-wait is real on either clock.
const holdsTheHost: DependencyCheck = async () => {
  const until = performance.now() + LOAD_MS
  while (performance.now() < until) { /* busy: the host is loaded */ }
}

// A check that never settles and says when it was called. runBounded starts
// a check's timer before it calls the check, so once `entered` resolves the
// bound's timer is scheduled and the clock can be advanced against it.
function neverSettlesOnceEntered(): { check: DependencyCheck, entered: Promise<void> } {
  let enter: () => void = () => {}
  const entered = new Promise<void>((resolve) => { enter = resolve })
  return { check: () => { enter(); return new Promise(() => {}) }, entered }
}

// I-0114: under host load the never-settling case measured 1453 ms of real
// time against a 1050 ms upper bound. These cases judge the bound on a fake
// clock, so only the time the test advances counts, never the host's.
// performance.now() is left real, so a busy-wait can stand in for that load.
const useFakeClock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })

describe('tower health routes', () => {
  let app: FastifyInstance | undefined

  afterEach(async () => {
    vi.useRealTimers()
    await app?.close()
    app = undefined
  })

  async function appWith(checks: Record<string, DependencyCheck> | undefined): Promise<FastifyInstance> {
    const consequent = await buildInMemoryConsequent()
    app = await buildApp({
      consequent,
      ...(checks ? { readinessCheck: createReadinessCheck(checks, { timeoutMs: BOUND_MS }) } : {}),
    })
    return app
  }

  it('GET /_health answers 200 without running any readiness check', async () => {
    let ran = false
    const server = await appWith({ consequent: async () => { ran = true } })

    const response = await server.inject({ method: 'GET', url: '/_health' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok' })
    expect(ran).toBe(false)
  })

  it('GET /_ready answers 200 when buildApp is given no readiness check', async () => {
    const server = await appWith(undefined)

    const response = await server.inject({ method: 'GET', url: '/_ready' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok' })
  })

  it('GET /_ready answers 200 when every check passes', async () => {
    const server = await appWith({ consequent: passes, contacts: passes })

    const response = await server.inject({ method: 'GET', url: '/_ready' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok' })
  })

  it('GET /_ready answers 503 naming a check that rejects', async () => {
    const server = await appWith({ consequent: passes, contacts: rejects })

    const response = await server.inject({ method: 'GET', url: '/_ready' })

    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({ status: 'unavailable', failed: ['contacts'] })
  })

  // Starts GET /_ready on the fake clock and checks it answers at BOUND_MS
  // exactly: not settled a millisecond before, 503 naming `consequent` at it.
  async function expectReadyFailsAtBound(sibling: DependencyCheck): Promise<void> {
    const { check, entered } = neverSettlesOnceEntered()
    const server = await appWith({ consequent: check, contacts: sibling })
    await server.ready()
    useFakeClock()

    let settled = false
    const pending = server.inject({ method: 'GET', url: '/_ready' }).then((response) => {
      settled = true
      return response
    })
    await entered

    await vi.advanceTimersByTimeAsync(BOUND_MS - 1)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    const response = await pending
    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({ status: 'unavailable', failed: ['consequent'] })
  }

  it('GET /_ready answers 503 at its bound naming a check that never settles', async () => {
    await expectReadyFailsAtBound(passes)
  })

  it('GET /_ready answers 503 at its bound on the fake clock while a sibling check holds the host past it in real time', async () => {
    await expectReadyFailsAtBound(holdsTheHost)
  })

  it('a sibling check holding the host takes GET /_ready past the old 1050 ms upper bound on the real clock, as I-0114 saw', async () => {
    const server = await appWith({ consequent: neverSettles, contacts: holdsTheHost })

    const started = Date.now()
    const response = await server.inject({ method: 'GET', url: '/_ready' })
    const elapsed = Date.now() - started

    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({ status: 'unavailable', failed: ['consequent'] })
    expect(elapsed).toBeGreaterThanOrEqual(BOUND_MS + 1000)
  })
})

describe('readiness check', () => {
  it('bounds each check below portcullis\'s 5 s resolve timeout by default', () => {
    expect(READINESS_CHECK_TIMEOUT_MS).toBe(2000)
    expect(READINESS_CHECK_TIMEOUT_MS).toBeLessThan(5000)
  })

  it('reports each failed check with its error and every check\'s elapsed time', async () => {
    const check = createReadinessCheck({ consequent: rejects, contacts: passes }, { timeoutMs: BOUND_MS })

    const result = await check()

    expect(result.ok).toBe(false)
    expect(result.failed).toEqual(['consequent'])
    expect(result.checks.find((c) => c.name === 'consequent')).toMatchObject({ ok: false, error: 'connection refused' })
    expect(result.checks.find((c) => c.name === 'contacts')).toMatchObject({ ok: true })
    for (const c of result.checks) expect(c.elapsed_ms).toBeGreaterThanOrEqual(0)
  })
})

// A pg client that records each statement and answers `to_regclass` with `present`.
function recordingClient(opts: { present: boolean, failOn?: RegExp }): { client: SqlClient, statements: string[], withClient: WithClient } {
  const statements: string[] = []
  const client: SqlClient = {
    async query(text: string) {
      statements.push(text)
      if (opts.failOn?.test(text)) throw new Error('canceling statement due to statement timeout')
      if (text.includes('to_regclass')) return { rows: [{ present: opts.present }] }
      return { rows: [] }
    },
  }
  const withClient: WithClient = (op) => op(client)
  return { client, statements, withClient }
}

describe('tableReadCheck', () => {
  it('reads the table in a transaction bounded by statement_timeout', async () => {
    const { statements, withClient } = recordingClient({ present: true })

    await tableReadCheck(withClient, 'identity_search', 2000)()

    expect(statements).toEqual([
      'BEGIN',
      'SET LOCAL statement_timeout = 2000',
      "SELECT to_regclass('identity_search') IS NOT NULL AS present",
      'SELECT 1 FROM identity_search LIMIT 1',
      'COMMIT',
    ])
  })

  it('passes without reading a table not created yet', async () => {
    const { statements, withClient } = recordingClient({ present: false })

    await tableReadCheck(withClient, 'identity_search', 2000)()

    expect(statements).not.toContain('SELECT 1 FROM identity_search LIMIT 1')
    expect(statements.at(-1)).toBe('COMMIT')
  })

  it('rolls back and fails when the read is cancelled', async () => {
    const { statements, withClient } = recordingClient({ present: true, failOn: /^SELECT 1 FROM/ })

    await expect(tableReadCheck(withClient, 'identity_search', 2000)()).rejects.toThrow('statement timeout')
    expect(statements.at(-1)).toBe('ROLLBACK')
  })

  it('refuses a table name that is not a plain identifier', () => {
    const { withClient } = recordingClient({ present: true })

    expect(() => tableReadCheck(withClient, 'identity_search; DROP TABLE x', 2000)).toThrow('not a plain table name')
  })
})

describe('selectOneCheck', () => {
  it('runs SELECT 1 on the pool', async () => {
    const { client, statements } = recordingClient({ present: true })

    await selectOneCheck(client)()

    expect(statements).toEqual(['SELECT 1'])
  })
})
