import type { FastifyInstance, FastifyPluginAsync } from 'fastify'
import type { ReadinessCheck } from '../lib/readiness.js'

// telemetry.md's health routes. Neither needs a token or a client
// certificate: the kubelet's probes call them with neither.
//
// - `GET /_health`: the process is up and serving HTTP. Touches no data store.
// - `GET /_ready`: every dependency answered within its bound
//   (`lib/readiness.ts`); else 503 naming the ones that did not (I-0051).
//
// Both log at `warn` and above only, so the probes' calls every few seconds
// do not fill the log with request lines.

/** Options for the health routes: the readiness check `/_ready` answers from. */
export interface HealthRoutesOptions {
  readiness: ReadinessCheck
}

const healthRoutes: FastifyPluginAsync<HealthRoutesOptions> = async function (app: FastifyInstance, opts) {
  app.get('/_health', { logLevel: 'warn' }, async () => ({ status: 'ok' }))

  app.get('/_ready', { logLevel: 'warn' }, async (_request, reply) => {
    const result = await opts.readiness()
    if (result.ok) return { status: 'ok' }
    app.log.warn(
      { component: 'readiness', failed: result.failed, checks: result.checks.filter((c) => !c.ok) },
      'readiness check failed',
    )
    return reply.code(503).send({ status: 'unavailable', failed: result.failed })
  })
}

export default healthRoutes
