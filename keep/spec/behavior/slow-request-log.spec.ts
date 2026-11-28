import { Writable } from 'node:stream'
import { afterEach, describe, expect, it } from 'vitest'
import Fastify, { type FastifyInstance } from 'fastify'
import { registerSlowRequestLog } from '../../src/lib/slow-request-log.js'

// Behavior tier for keep's slow-request log (I-0056): a request slower than
// the threshold logs one `warn` line while it is still open; a fast one logs
// nothing.

const THRESHOLD_MS = 50

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('slow-request log', () => {
  let app: FastifyInstance | undefined

  afterEach(async () => {
    await app?.close()
    app = undefined
  })

  async function appWithLog(): Promise<{ app: FastifyInstance, lines: Record<string, unknown>[], release: () => void }> {
    const lines: Record<string, unknown>[] = []
    const stream = new Writable({
      write(chunk, _enc, done) {
        for (const line of String(chunk).split('\n').filter(Boolean)) lines.push(JSON.parse(line))
        done()
      },
    })
    let release: () => void = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    const instance = Fastify({ logger: { level: 'warn', stream } })
    registerSlowRequestLog(instance, { thresholdMs: THRESHOLD_MS })
    // Routes in their own plugin, registered after the hooks, as build-app.ts does.
    await instance.register(async (scoped) => {
      scoped.get('/fast', async () => ({ ok: true }))
      scoped.post('/held/:id', async () => {
        await held
        return { ok: true }
      })
    })
    app = instance
    return { app: instance, lines, release: () => release() }
  }

  const slowLines = (lines: Record<string, unknown>[]) => lines.filter((l) => l.msg === 'slow request')

  it('logs nothing for a request under the threshold', async () => {
    const { app, lines } = await appWithLog()
    const res = await app.inject({ method: 'GET', url: '/fast' })
    expect(res.statusCode).toBe(200)
    await sleep(THRESHOLD_MS * 2)
    expect(slowLines(lines)).toHaveLength(0)
  })

  it('logs one warn line while a request is held open past the threshold, with its route pattern', async () => {
    const { app, lines, release } = await appWithLog()
    const pending = app.inject({ method: 'POST', url: '/held/sub-123?token=secret' })
    await sleep(THRESHOLD_MS * 3)

    // Still open: the line names the route before the request ends.
    const logged = slowLines(lines)
    expect(logged).toHaveLength(1)
    const line = logged[0]
    expect(line.level).toBe(40)
    expect(line.component).toBe('slow-request-log')
    expect(line.route).toBe('/held/:id')
    expect(line.method).toBe('POST')
    expect(line.phase).toBe('open')
    expect(line.elapsed_ms as number).toBeGreaterThanOrEqual(THRESHOLD_MS)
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
