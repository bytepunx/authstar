import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FastifyInstance } from 'fastify'
import buildApp from '../../src/lib/build-app.js'
import { searchCriteria, type ConsequentApi } from '../../src/lib/consequent-types.js'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { createFakeStripeClientFactory, createFakeStripeState, type FakeStripeState } from '../lib/fake-stripe-client.js'
import { createInMemoryStripeConfigStore } from '../../src/lib/stripe-config.js'
import { createRoleReferenceCache } from '../../src/lib/role-reference-cache.js'
import { createInMemoryEntitlementPublisher, createInMemorySequenceProvider, type EntitlementEvent } from '../../src/lib/entitlement-publisher.js'
import { createInternalJwtFixture, bearer } from '../lib/internal-jwt.js'
import { createSecretHasher } from '../../src/lib/hash.js'

// Behavior tier, I-0056: keep's first checkout.session.completed after a
// restart never answered, so portcullis gave up with a 502 and nothing in
// keep's log named the call. The leading hypothesis (I-0059) is a consequent
// command whose promise never settles. Here the event's `stripeEvent.record`
// never settles: the webhook must answer 500 within its bound, and Stripe's
// redelivery of the same event must then be handled once, publishing the
// conversion once across both deliveries. Without the bound the first post
// hangs, and the test's own timeout fails it.

const BOUND_MS = 50
const PLAN_ROLES = [{ application: 'demo-app', role: 'member' }]

describe('stripe webhook -- a consequent call that never settles', () => {
  let app: FastifyInstance
  let consequent: ConsequentApi
  let stripeState: FakeStripeState
  let publisher: { published: EntitlementEvent[] }

  beforeEach(async () => {
    consequent = await buildInMemoryConsequent()
    stripeState = createFakeStripeState()
    const stripeConfig = createInMemoryStripeConfigStore()
    publisher = createInMemoryEntitlementPublisher()
    const jwt = await createInternalJwtFixture()
    app = await buildApp({
      consequent,
      stripeClients: createFakeStripeClientFactory(stripeState),
      stripeConfig,
      roleCache: createRoleReferenceCache({ acme: { 'demo-app': ['member'] } }),
      entitlements: publisher,
      sequences: createInMemorySequenceProvider(),
      authstarGetKey: jwt.getKey,
      secretHasher: createSecretHasher('test-credential-salt'),
      consequentTimeoutMs: BOUND_MS,
    })
    await stripeConfig.set('acme', { secretKey: 'sk_test_acme', webhookSecret: 'whsec_acme' })
    stripeState.prices.set('price_basic', { unitAmount: 1000, currency: 'usd', interval: 'month' })
    const manage = bearer(await jwt.signToken({ permissions: ['billing:manage'] }))
    const mapping = await app.inject({
      method: 'POST',
      url: '/tenants/acme/plan-mappings',
      headers: manage,
      payload: { stripePriceId: 'price_basic', name: 'Basic', roles: PLAN_ROLES },
    })
    expect(mapping.statusCode).toBe(201)
    stripeState.subscriptions.set('sub_hung', {
      id: 'sub_hung',
      customer: 'cus_hung',
      status: 'active',
      currentPeriodEnd: 1_700_000_000,
      stripePriceId: 'price_basic',
      metadata: { scope: JSON.stringify({ account: 'acct_hung' }) },
    })
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await app.close()
  })

  function post(payload: string) {
    return app.inject({
      method: 'POST',
      url: '/_authstar/webhooks/stripe',
      headers: { 'x-authstar-tenant-slug': 'acme', 'stripe-signature': 'valid:whsec_acme', 'content-type': 'application/json' },
      payload,
    })
  }

  it('answers 500 within the bound, and the redelivery is handled once', async () => {
    const original = consequent.handle.bind(consequent)
    let recordCalls = 0
    vi.spyOn(consequent, 'handle').mockImplementation((id, topic, message) => {
      if (topic === 'stripeEvent.record' && ++recordCalls === 1) return new Promise(() => {})
      return original(id, topic, message)
    })
    const payload = JSON.stringify({
      id: 'evt_hung_checkout',
      type: 'checkout.session.completed',
      data: { object: { id: 'cs_hung', customer: 'cus_hung', subscription: 'sub_hung' } },
    })

    const started = Date.now()
    const first = await post(payload)
    expect(first.statusCode).toBe(500)
    expect(Date.now() - started).toBeLessThan(1000)

    const second = await post(payload)
    expect(second.statusCode).toBe(200)
    expect(second.json()).toEqual({ received: true })

    const conversions = publisher.published.filter((e) => e.type === 'entitlement.converted-to-paid')
    expect(conversions).toHaveLength(1)
    const subscriptions = await consequent.find('subscription', searchCriteria({ tenant: 'acme' }))
    expect(subscriptions).toHaveLength(1)

    const third = await post(payload)
    expect(third.json()).toEqual({ received: true, duplicate: true })
  }, 3000)
})
