import type { FastifyInstance, FastifyPluginAsync, FastifyRequest } from 'fastify'
import { searchCriteria } from '../lib/consequent-types.js'
import type { SubscriptionState } from '../actors/subscription_actor.js'
import type { PlanMappingState } from '../actors/plan_mapping_actor.js'
import { scopesEqual } from '../lib/scope.js'

// Story keep/006 and ADR 0071: the self-service `/me/*` family. No tenant or
// account in the URL -- both come from the forwarded internal JWT, which
// portcullis minted for this session and whose tenant hint picked the key
// that verified it. Reached only through portcullis's gated
// `/_authstar/me/subscription` forward, never by a browser directly.

export interface MeSubscriptionResponse {
  status: SubscriptionState['status'] | null
  planName: string | null
  currentPeriodEnd: string | null
}

const NONE: MeSubscriptionResponse = { status: null, planName: null, currentPeriodEnd: null }

// Statuses under which a subscription no longer entitles anything; a live
// subscription for the same account wins over one of these.
const ENDED = new Set(['canceled', 'incomplete_expired'])

// How long a widget should wait before asking again after a degraded token:
// portcullis mints one only while tower is unreachable, which a restart
// clears in seconds (S-0038).
export const RETRY_AFTER_SECONDS = 5

export type MeRefusal = 'no_token' | 'degraded' | 'no_account'

/** Says why a caller's claims cannot read their own subscription, or undefined when they can. */
export function refusalOf(claims: FastifyRequest['authstar']): MeRefusal | undefined {
  if (!claims) return 'no_token'
  // ADR 0003: a degraded token means tower was unreachable, so who the
  // caller is stays unknown -- not denied.
  if (claims.enrichmentStatus !== 'ok') return 'degraded'
  if (!claims.accountId) return 'no_account'
  return undefined
}

/** Picks the subscription the widget should describe: a live one first, else the newest. */
export function pickSubscription(subscriptions: SubscriptionState[]): SubscriptionState | undefined {
  const byNewest = [...subscriptions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return byNewest.find((s) => !ENDED.has(s.status)) ?? byNewest[0]
}

const meRoutes: FastifyPluginAsync = async function (app: FastifyInstance) {
  app.get('/me/subscription', async (request, reply) => {
    const claims = request.authstar
    const refusal = refusalOf(claims)
    if (refusal || !claims?.accountId) {
      request.log.info({ case: refusal, tenant: claims?.tenant }, 'me subscription refused')
      // A degraded token is "unknown", so the widget is told to try again;
      // no token and a token with no account yet are "not you".
      if (refusal === 'degraded') {
        return reply.code(503).header('retry-after', String(RETRY_AFTER_SECONDS)).send({ error: 'unavailable' })
      }
      return reply.code(403).send({ error: 'forbidden' })
    }
    const scope = { account: claims.accountId }
    const instances = await app.consequent.find('subscription', searchCriteria({ tenant: claims.tenant }))
    const own = instances
      .map((i) => i.state as unknown as SubscriptionState)
      .filter((s) => s.createdAt && scopesEqual(s.scope, scope))
    const subscription = pickSubscription(own)
    if (!subscription) return NONE

    const mappings = await app.consequent.find('planMapping', searchCriteria({ tenant: claims.tenant, stripePriceId: subscription.stripePriceId }))
    const mapping = mappings.map((i) => i.state as unknown as PlanMappingState)[0]
    const response: MeSubscriptionResponse = {
      status: subscription.status,
      planName: mapping?.name ?? null,
      currentPeriodEnd: subscription.currentPeriodEnd,
    }
    return response
  })
}

export default meRoutes
