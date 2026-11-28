import type { FastifyInstance, FastifyRequest } from 'fastify'

// I-0056: keep's log showed only that a `POST /_authstar/webhooks/stripe`
// was received after a restart and never completed, so it could not say
// where keep waited. A request still open after the threshold, or one that
// finished over it, now logs one `warn` line, so the next stall names its
// route and how long it had run. Ported from tower's own slow-request log
// (I-0051); keep has no readiness check, so the line carries none.
//
// The line carries the route pattern, the method, and the elapsed time:
// never a body, a header, a query string, or an identifier (logging.md).

/** How long a request may run before it is logged as slow, in milliseconds. */
export const SLOW_REQUEST_THRESHOLD_MS = 2000

/** Options for the slow-request log: its threshold. */
export interface SlowRequestLogOptions {
  thresholdMs?: number
}

interface RequestState {
  started: number
  timer?: NodeJS.Timeout
  logged: boolean
}

/**
 * Adds hooks to `app` that log, once per request, a request slower than the
 * threshold. Call it on the root instance before the routes are registered,
 * so its hooks reach every route plugin.
 */
export function registerSlowRequestLog(app: FastifyInstance, opts: SlowRequestLogOptions = {}): void {
  const thresholdMs = opts.thresholdMs ?? SLOW_REQUEST_THRESHOLD_MS
  const states = new WeakMap<FastifyRequest, RequestState>()

  const logSlow = (request: FastifyRequest, state: RequestState, phase: 'open' | 'completed'): void => {
    if (state.logged) return
    state.logged = true
    request.log.warn({
      component: 'slow-request-log',
      route: request.routeOptions.url ?? 'unmatched',
      method: request.method,
      phase,
      elapsed_ms: Date.now() - state.started,
      threshold_ms: thresholdMs,
    }, 'slow request')
  }

  app.addHook('onRequest', async (request) => {
    const state: RequestState = { started: Date.now(), logged: false }
    state.timer = setTimeout(() => logSlow(request, state, 'open'), thresholdMs)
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
    if (!state.logged && Date.now() - state.started >= thresholdMs) logSlow(request, state, 'completed')
  })
}
