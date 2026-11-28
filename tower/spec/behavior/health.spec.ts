import { afterEach, describe, expect, it } from 'vitest'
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
// check that failed or did not answer within its bound.

const BOUND_MS = 50

const passes: DependencyCheck = async () => {}
const rejects: DependencyCheck = async () => { throw new Error('connection refused') }
const neverSettles: DependencyCheck = () => new Promise(() => {})

describe('tower health routes', () => {
  let app: FastifyInstance | undefined

  afterEach(async () => {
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

  it('GET /_ready answers 503 within its bound naming a check that never settles', async () => {
    const server = await appWith({ consequent: neverSettles, contacts: passes })

    const started = Date.now()
    const response = await server.inject({ method: 'GET', url: '/_ready' })
    const elapsed = Date.now() - started

    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({ status: 'unavailable', failed: ['consequent'] })
    expect(elapsed).toBeGreaterThanOrEqual(BOUND_MS - 5)
    expect(elapsed).toBeLessThan(BOUND_MS + 1000)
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
