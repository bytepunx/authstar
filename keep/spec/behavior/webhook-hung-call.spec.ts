import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LightMyRequestResponse } from 'fastify'
import { searchCriteria } from '../../src/lib/consequent-types.js'
import type { EntitlementEvent } from '../../src/lib/entitlement-publisher.js'
import buildTestApp, { type TestApp } from '../lib/test-app.js'

// Behavior tier, I-0056: keep's first checkout.session.completed after a
// restart never answered, so portcullis gave up with a 502 and nothing in
// keep's log named the call. The leading hypothesis (I-0059) is a consequent
// command whose promise never settles. Here the event's `stripeEvent.record`
// never settles: the webhook must answer 500 within its bound, and Stripe's
// redelivery of the same event must then be handled once, publishing the
// conversion once across both deliveries. Without the bound the first post
// hangs, and the test's own timeout fails it.
//
// I-0068: the same hang came back past that bound, which wraps only
// `consequent.handle`. Every other await on the checkout path has none: the
// `isProcessed` fetch, each `find` and `fetch`, the Stripe call, and each
// publish. Each case below hangs one of them on the first delivery and
// expects a 500 within the test's deadline. They fail until the webhook
// bounds the whole request (S-0075).

const BOUND_MS = 50
const TEST_DEADLINE_MS = 1000
const PLAN_ROLES = [{ application: 'demo-app', role: 'member' }]

const CHECKOUT = JSON.stringify({
  id: 'evt_hung_checkout',
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_hung', customer: 'cus_hung', subscription: 'sub_hung' } },
})

// What a case makes hang, and whether the request reached it.
interface Hang {
  reached(): boolean
}

// Resolves with the response, or rejects once `ms` pass with no answer.
function within(response: Promise<LightMyRequestResponse>, ms: number): Promise<LightMyRequestResponse> {
  let timer: NodeJS.Timeout | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`webhook gave no answer within ${ms} ms`)), ms)
  })
  return Promise.race([response, deadline]).finally(() => clearTimeout(timer))
}

describe('stripe webhook -- a call that never settles', () => {
  let t: TestApp

  beforeEach(async () => {
    t = await buildTestApp(undefined, { consequentTimeoutMs: BOUND_MS })
    await t.stripeConfig.set('acme', { secretKey: 'sk_test_acme', webhookSecret: 'whsec_acme' })
    t.stripeState.prices.set('price_basic', { unitAmount: 1000, currency: 'usd', interval: 'month' })
    const mapping = await t.app.inject({
      method: 'POST',
      url: '/tenants/acme/plan-mappings',
      headers: await t.headers({ permissions: ['billing:manage'] }),
      payload: { stripePriceId: 'price_basic', name: 'Basic', roles: PLAN_ROLES },
    })
    expect(mapping.statusCode).toBe(201)
    t.stripeState.subscriptions.set('sub_hung', {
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
    await t.app.close()
  })

  function post(payload: string) {
    return t.app.inject({
      method: 'POST',
      url: '/_authstar/webhooks/stripe',
      headers: { 'x-authstar-tenant-slug': 'acme', 'stripe-signature': 'valid:whsec_acme', 'content-type': 'application/json' },
      payload,
    })
  }

  // The first `consequent.<method>` call on `actorType` never settles.
  function hangConsequent(method: 'fetch' | 'find', actorType: string): Hang {
    let reached = false
    const original = t.consequent[method].bind(t.consequent) as (...args: unknown[]) => Promise<unknown>
    vi.spyOn(t.consequent, method).mockImplementation(((type: string, ...rest: unknown[]) => {
      if (type === actorType && !reached) {
        reached = true
        return new Promise(() => {})
      }
      return original(type, ...rest)
    }) as never)
    return { reached: () => reached }
  }

  // The first publish of an event of `eventType` never settles.
  function hangPublish(eventType: EntitlementEvent['type']): Hang {
    let reached = false
    const publisher = t.app.entitlements
    const publish = publisher.publish.bind(publisher)
    vi.spyOn(publisher, 'publish').mockImplementation((event) => {
      if (event.type === eventType && !reached) {
        reached = true
        return new Promise(() => {})
      }
      return publish(event)
    })
    return { reached: () => reached }
  }

  // The first `getSubscription` call to Stripe never answers.
  function hangStripe(): Hang {
    t.stripeState.hangs.add('getSubscription')
    return { reached: () => !t.stripeState.hangs.has('getSubscription') }
  }

  it('answers 500 within the bound, and the redelivery is handled once', async () => {
    const original = t.consequent.handle.bind(t.consequent)
    let recordCalls = 0
    vi.spyOn(t.consequent, 'handle').mockImplementation((id, topic, message) => {
      if (topic === 'stripeEvent.record' && ++recordCalls === 1) return new Promise(() => {})
      return original(id, topic, message)
    })

    const started = Date.now()
    const first = await post(CHECKOUT)
    expect(first.statusCode).toBe(500)
    expect(Date.now() - started).toBeLessThan(1000)

    const second = await post(CHECKOUT)
    expect(second.statusCode).toBe(200)
    expect(second.json()).toEqual({ received: true })

    const conversions = t.publisher.published.filter((e) => e.type === 'entitlement.converted-to-paid')
    expect(conversions).toHaveLength(1)
    const subscriptions = await t.consequent.find('subscription', searchCriteria({ tenant: 'acme' }))
    expect(subscriptions).toHaveLength(1)

    const third = await post(CHECKOUT)
    expect(third.json()).toEqual({ received: true, duplicate: true })
  }, 3000)

  // One case per await on checkout.session.completed's path that no bound
  // covers, in the order the webhook reaches them.
  const unbounded: Array<{ name: string, arm: () => Hang }> = [
    { name: 'the isProcessed fetch of stripeEvent', arm: () => hangConsequent('fetch', 'stripeEvent') },
    { name: 'the Stripe getSubscription call', arm: () => hangStripe() },
    { name: 'the find of customer', arm: () => hangConsequent('find', 'customer') },
    { name: 'the fetch of the created customer', arm: () => hangConsequent('fetch', 'customer') },
    { name: 'the find of planMapping', arm: () => hangConsequent('find', 'planMapping') },
    { name: 'the fetch of subscription', arm: () => hangConsequent('fetch', 'subscription') },
    { name: 'the find of trial', arm: () => hangConsequent('find', 'trial') },
    { name: 'the converted-to-paid publish', arm: () => hangPublish('entitlement.converted-to-paid') },
    { name: 'the role-granted publish', arm: () => hangPublish('entitlement.role-granted') },
  ]

  it.fails.each(unbounded)('answers 500 within the deadline when $name never settles', async ({ arm }) => {
    const hang = arm()
    const first = await within(post(CHECKOUT), TEST_DEADLINE_MS)
    expect(first.statusCode).toBe(500)
    expect(hang.reached()).toBe(true)
  }, 3000)
})
