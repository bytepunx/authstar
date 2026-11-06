import type { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { requirePermission } from '../lib/permissions.js'

// Per design/adrs/0110 (refines ADR 0041): a read-only list of the tenant's
// active Stripe prices, read live with the tenant's own secret key (ADR
// 0046), so web's plan-mapping form can offer them instead of asking for a
// pasted price ID. No cache -- a price created a moment ago is listed. The
// key is never logged or returned.

const tenantParamsSchema = {
  type: 'object',
  required: ['tenantSlug'],
  properties: { tenantSlug: { type: 'string' } },
} as const

const stripePriceRoutes: FastifyPluginAsync = async function (app: FastifyInstance) {
  app.get(
    '/tenants/:tenantSlug/stripe-prices',
    { schema: { params: tenantParamsSchema }, preHandler: requirePermission('billing:manage') },
    async (request, reply) => {
      const { tenantSlug } = request.params as { tenantSlug: string }

      const config = await app.stripeConfig.get(tenantSlug)
      if (!config) {
        return reply.code(409).send({ error: 'tenant has no stripe configuration' })
      }

      try {
        return await app.stripeClients.dial(config.secretKey).listActivePrices()
      } catch (err) {
        // Logged once here, at the boundary that handles it; the error from
        // Stripe's SDK never carries the secret key.
        request.log.error({ err, tenantSlug }, 'stripe price listing failed')
        return reply.code(502).send({ error: 'stripe could not list prices' })
      }
    },
  )
}

export default stripePriceRoutes
