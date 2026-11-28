import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { ReadinessCheck, ReadinessResult } from './readiness.js'

// I-0051: tower's log showed only that a `POST /identities/resolve` never
// completed and that the next request took 17.3 s; it could not say whether
// Postgres or tower itself was waiting. A request still open after the
// threshold, or one that finished over it, now logs one `warn` line with a
// run of the readiness check made then, so the next instance says whether a
// read of the identity search table and a `SELECT 1` answered while the
// request waited.
//
// The line carries the route pattern, the method, and the elapsed time:
// never a body, a header, a query string, or an identifier (logging.md).

/** How long a request may run before it is logged as slow, in milliseconds. */
export const SLOW_REQUEST_THRESHOLD_MS = 2000

// The health routes are left out: `/_ready` runs the same check, bounded at
// 2 s, so it can take about the threshold by design, and the probes call it
// every few seconds; logging it would only repeat what its 503 says.
const EXCLUDED_ROUTES = new Set(['/_health', '/_ready'])

/** Options for the slow-request log: the readiness check it runs, and its threshold. */
export interface SlowRequestLogOptions {
  readiness: ReadinessCheck
  thresholdMs?: number
}

interface RequestState {
  started: number
  timer?: NodeJS.Timeout
  logged: boolean
}

function checkFields(result: ReadinessResult) {
  return {
    ok: result.ok,
    failed: result.failed,
    checks: result.checks.map((c) => ({ name: c.name, ok: c.ok, elapsed_ms: c.elapsed_ms, ...(c.error ? { error: c.error } : {}) })),
  }
}

/**
 * Adds hooks to `app` that log, once per request, a request slower than the
 * threshold with a timed readiness check. Call it on the root instance before
 * the routes are registered, so its hooks reach every route plugin.
 */
export function registerSlowRequestLog(app: FastifyInstance, opts: SlowRequestLogOptions): void {
  const thresholdMs = opts.thresholdMs ?? SLOW_REQUEST_THRESHOLD_MS
  const states = new WeakMap<FastifyRequest, RequestState>()

  const logSlow = async (request: FastifyRequest, state: RequestState, phase: 'open' | 'completed'): Promise<void> => {
    if (state.logged) return
    state.logged = true
    let readiness: ReturnType<typeof checkFields> | { error: string }
    try {
      readiness = checkFields(await opts.readiness())
    } catch (err) {
      readiness = { error: (err as Error).message }
    }
    request.log.warn({
      component: 'slow-request-log',
      route: request.routeOptions.url ?? 'unmatched',
      method: request.method,
      phase,
      elapsed_ms: Date.now() - state.started,
      threshold_ms: thresholdMs,
      readiness,
    }, 'slow request')
  }

  app.addHook('onRequest', async (request) => {
    if (EXCLUDED_ROUTES.has(request.routeOptions.url ?? '')) return
    const state: RequestState = { started: Date.now(), logged: false }
    state.timer = setTimeout(() => {
      void logSlow(request, state, 'open')
    }, thresholdMs)
    // A request that never finishes must not hold the process open.
    state.timer.unref()
    states.set(request, state)
  })

  app.addHook('onResponse', async (request) => {
    const state = states.get(request)
    if (!state) return
    clearTimeout(state.timer)
    states.delete(request)
    // The timer may not have run if the event loop itself was held: log it now.
    if (!state.logged && Date.now() - state.started >= thresholdMs) await logSlow(request, state, 'completed')
  })
}
