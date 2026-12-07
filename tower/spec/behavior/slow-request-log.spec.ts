import { Writable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Fastify, { type FastifyInstance } from 'fastify'
import { registerSlowRequestLog } from '../../src/lib/slow-request-log.js'
import { createReadinessCheck, type ReadinessCheck } from '../../src/lib/readiness.js'

// Behavior tier for tower's slow-request log (I-0051): a request slower than
// the threshold logs one `warn` line with a run of the readiness check; a fast
// one logs nothing, and the health routes are left out. The fast cases run on
// a fake clock (S-0097, as I-0066 found in keep's twin).

const THRESHOLD_MS = 50

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('slow-request log', () => {
  let app: FastifyInstance | undefined

  afterEach(async () => {
    vi.useRealTimers()
    await app?.close()
    app = undefined
  })

  async function appWith(readiness: ReadinessCheck): Promise<{ app: FastifyInstance, lines: Record<string, unknown>[] }> {
    const lines: Record<string, unknown>[] = []
    const stream = new Writable({
      write(chunk, _enc, done) {
        for (const line of String(chunk).split('\n').filter(Boolean)) lines.push(JSON.parse(line))
        done()
      },
    })
    const instance = Fastify({ logger: { level: 'warn', stream } })
    registerSlowRequestLog(instance, { readiness, thresholdMs: THRESHOLD_MS })
    // Routes in their own plugin, registered after the hooks, as build-app.ts does.
    await instance.register(async (scoped) => {
      scoped.get('/fast', async () => ({ ok: true }))
      // Stands in for a loaded host: holds the event loop past the threshold
      // in real time. performance.now() is never faked.
      scoped.get('/loaded', async () => {
        const until = performance.now() + THRESHOLD_MS * 1.5
        while (performance.now() < until) { /* busy: the host is loaded */ }
        return { ok: true }
      })
      scoped.get('/slow/:id', async () => {
        await sleep(THRESHOLD_MS * 3)
        return { ok: true }
      })
      scoped.get('/_ready', async () => {
        await sleep(THRESHOLD_MS * 3)
        return { status: 'ok' }
      })
      scoped.get('/_health', async () => {
        await sleep(THRESHOLD_MS * 3)
        return { status: 'ok' }
      })
    })
    app = instance
    return { app: instance, lines }
  }

  const slowLines = (lines: Record<string, unknown>[]) => lines.filter((l) => l.msg === 'slow request')

  // Under host load a /fast request can take longer than 50 ms of real time
  // and be logged as slow (I-0081; I-0066 in keep). The fast cases judge the
  // request on a fake clock, so only the time the test advances counts, never
  // the host's. performance.now() is left real, so a busy-wait can stand in
  // for that load.
  const useFakeClock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })

  it('logs nothing for a request under the threshold', async () => {
    const { app, lines } = await appWith(createReadinessCheck({ consequent: async () => {} }))
    await app.ready()
    useFakeClock()
    const res = await app.inject({ method: 'GET', url: '/fast' })
    expect(res.statusCode).toBe(200)
    await vi.advanceTimersByTimeAsync(THRESHOLD_MS * 2)
    expect(slowLines(lines)).toHaveLength(0)
  })

  it('logs a request the host holds past the threshold on the real clock, as I-0081 saw', async () => {
    const { app, lines } = await appWith(createReadinessCheck({ consequent: async () => {} }))
    const res = await app.inject({ method: 'GET', url: '/loaded' })
    expect(res.statusCode).toBe(200)
    // The line is written once the readiness check run on completion settles.
    await sleep(THRESHOLD_MS)
    const logged = slowLines(lines)
    expect(logged).toHaveLength(1)
    expect(logged[0].route).toBe('/loaded')
    expect(logged[0].phase).toBe('completed')
  })

  it('logs nothing on the fake clock for a request the host holds past the threshold in real time', async () => {
    const { app, lines } = await appWith(createReadinessCheck({ consequent: async () => {} }))
    await app.ready()
    useFakeClock()
    const res = await app.inject({ method: 'GET', url: '/loaded' })
    expect(res.statusCode).toBe(200)
    await vi.advanceTimersByTimeAsync(THRESHOLD_MS * 2)
    expect(slowLines(lines)).toHaveLength(0)
  })

  it('logs one warn line for a slow request, with the route pattern and the readiness check run then', async () => {
    const readiness = createReadinessCheck({
      consequent: async () => {},
      contacts: async () => { throw new Error('connection refused') },
    }, { timeoutMs: THRESHOLD_MS })
    const { app, lines } = await appWith(readiness)
    const res = await app.inject({ method: 'GET', url: '/slow/acct-123?token=secret' })
    expect(res.statusCode).toBe(200)
    await sleep(THRESHOLD_MS)

    const logged = slowLines(lines)
    expect(logged).toHaveLength(1)
    const line = logged[0]
    expect(line.level).toBe(40)
    expect(line.component).toBe('slow-request-log')
    expect(line.route).toBe('/slow/:id')
    expect(line.method).toBe('GET')
    expect(line.phase).toBe('open')
    expect(line.elapsed_ms as number).toBeGreaterThanOrEqual(THRESHOLD_MS)
    const readinessField = line.readiness as { ok: boolean, failed: string[], checks: { name: string, ok: boolean, error?: string }[] }
    expect(readinessField.ok).toBe(false)
    expect(readinessField.failed).toEqual(['contacts'])
    expect(readinessField.checks.map((c) => [c.name, c.ok])).toEqual([['consequent', true], ['contacts', false]])
    expect(readinessField.checks[1].error).toBe('connection refused')
    // No identifier, query, or header reaches the line.
    expect(JSON.stringify(line)).not.toContain('acct-123')
    expect(JSON.stringify(line)).not.toContain('secret')
  })

  it('logs a readiness check that throws as its error', async () => {
    const { app, lines } = await appWith(async () => { throw new Error('check broke') })
    await app.inject({ method: 'GET', url: '/slow/x' })
    await sleep(THRESHOLD_MS)
    const logged = slowLines(lines)
    expect(logged).toHaveLength(1)
    expect(logged[0].readiness).toEqual({ error: 'check broke' })
  })

  it('leaves out the health routes', async () => {
    const { app, lines } = await appWith(createReadinessCheck({ consequent: async () => {} }))
    await app.inject({ method: 'GET', url: '/_ready' })
    await app.inject({ method: 'GET', url: '/_health' })
    await sleep(THRESHOLD_MS)
    expect(slowLines(lines)).toHaveLength(0)
  })
})
