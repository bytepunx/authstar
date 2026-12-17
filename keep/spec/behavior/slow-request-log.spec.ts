import { Writable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Fastify, { type FastifyInstance } from 'fastify'
import { registerSlowRequestLog } from '../../src/lib/slow-request-log.js'

// Behavior tier for keep's slow-request log (I-0056): a request slower than
// the threshold logs one `warn` line while it is still open; a fast one logs
// nothing. The fast cases run on a fake clock (I-0066), and so does the
// held-open case (I-0096).

const THRESHOLD_MS = 50

describe('slow-request log', () => {
  let app: FastifyInstance | undefined

  afterEach(async () => {
    vi.useRealTimers()
    await app?.close()
    app = undefined
  })

  async function appWithLog(): Promise<{ app: FastifyInstance, lines: Record<string, unknown>[], release: () => void, entered: Promise<void> }> {
    const lines: Record<string, unknown>[] = []
    const stream = new Writable({
      write(chunk, _enc, done) {
        for (const line of String(chunk).split('\n').filter(Boolean)) lines.push(JSON.parse(line))
        done()
      },
    })
    let release: () => void = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    // Resolves once the held route runs, so its onRequest hook has started the timer.
    let enter: () => void = () => {}
    const entered = new Promise<void>((resolve) => { enter = resolve })
    const instance = Fastify({ logger: { level: 'warn', stream } })
    registerSlowRequestLog(instance, { thresholdMs: THRESHOLD_MS })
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
      scoped.post('/held/:id', async () => {
        enter()
        await held
        return { ok: true }
      })
    })
    app = instance
    return { app: instance, lines, release: () => release(), entered }
  }

  const slowLines = (lines: Record<string, unknown>[]) => lines.filter((l) => l.msg === 'slow request')

  // I-0066: under host load a /fast request took longer than 50 ms of real
  // time and was logged as slow. The fast cases judge the request on a fake
  // clock, so only the time the test advances counts, never the host's.
  // performance.now() is left real, so a busy-wait can stand in for that load.
  const useFakeClock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })

  it('logs nothing for a request under the threshold', async () => {
    const { app, lines } = await appWithLog()
    await app.ready()
    useFakeClock()
    const res = await app.inject({ method: 'GET', url: '/fast' })
    expect(res.statusCode).toBe(200)
    vi.advanceTimersByTime(THRESHOLD_MS * 2)
    expect(slowLines(lines)).toHaveLength(0)
  })

  it('logs a request the host holds past the threshold on the real clock, as I-0066 saw', async () => {
    const { app, lines } = await appWithLog()
    const res = await app.inject({ method: 'GET', url: '/loaded' })
    expect(res.statusCode).toBe(200)
    const logged = slowLines(lines)
    expect(logged).toHaveLength(1)
    expect(logged[0].route).toBe('/loaded')
    expect(logged[0].phase).toBe('completed')
  })

  it('logs nothing on the fake clock for a request the host holds past the threshold in real time', async () => {
    const { app, lines } = await appWithLog()
    await app.ready()
    useFakeClock()
    const res = await app.inject({ method: 'GET', url: '/loaded' })
    expect(res.statusCode).toBe(200)
    vi.advanceTimersByTime(THRESHOLD_MS * 2)
    expect(slowLines(lines)).toHaveLength(0)
  })

  // I-0096: on the real clock the held-open line once carried 49 ms against a
  // 50 ms threshold. Node times a timer from the event loop's cached time,
  // read before the hook stamps `started` with Date.now(), so the timer can
  // fire a millisecond short of the threshold by Date.now(). Faking the timer
  // alone, with Date left real, puts the two on different clocks as that
  // failure did, and the open line falls under the threshold without load.
  it('logs an open line under the threshold when the timer and Date run on different clocks, as I-0096 saw', async () => {
    const { app, lines, release, entered } = await appWithLog()
    await app.ready()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const pending = app.inject({ method: 'POST', url: '/held/1' })
    await entered
    vi.advanceTimersByTime(THRESHOLD_MS)

    const logged = slowLines(lines)
    expect(logged).toHaveLength(1)
    expect(logged[0].phase).toBe('open')
    expect(logged[0].elapsed_ms as number).toBeLessThan(THRESHOLD_MS)

    release()
    expect((await pending).statusCode).toBe(200)
  })

  // The held-open case runs on one fake clock for the timer and Date, so the
  // line carries exactly the time the test advanced, whatever the host's load.
  it('logs one warn line while a request is held open past the threshold, with its route pattern', async () => {
    const { app, lines, release, entered } = await appWithLog()
    await app.ready()
    useFakeClock()
    const pending = app.inject({ method: 'POST', url: '/held/sub-123?token=secret' })
    await entered
    vi.advanceTimersByTime(THRESHOLD_MS * 3)

    // Still open: the line names the route before the request ends.
    const logged = slowLines(lines)
    expect(logged).toHaveLength(1)
    const line = logged[0]
    expect(line.level).toBe(40)
    expect(line.component).toBe('slow-request-log')
    expect(line.route).toBe('/held/:id')
    expect(line.method).toBe('POST')
    expect(line.phase).toBe('open')
    // The timer fires at the threshold, and Date has moved by exactly that.
    expect(line.elapsed_ms).toBe(THRESHOLD_MS)
    expect(line.threshold_ms).toBe(THRESHOLD_MS)
    // No identifier, query, or header reaches the line.
    expect(JSON.stringify(line)).not.toContain('sub-123')
    expect(JSON.stringify(line)).not.toContain('secret')

    release()
    const res = await pending
    expect(res.statusCode).toBe(200)
    // Once per request: finishing does not log it again.
    expect(slowLines(lines)).toHaveLength(1)
  })
})
