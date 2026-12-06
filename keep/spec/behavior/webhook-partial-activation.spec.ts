import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { searchCriteria } from '../../src/lib/consequent-types.js'
import { ConsequentCallTimeoutError } from '../../src/lib/bounded-handle.js'
import type { SubscriptionState } from '../../src/actors/subscription_actor.js'
import buildTestApp, { type TestApp } from '../lib/test-app.js'

// Behavior tier, I-0069: keep's first checkout.session.completed after a
// restart answered 500 at the 10 s bound after `subscription.create` had
// landed, and tower never got the plan's role. The event was not recorded,
// so Stripe's redelivery ran the handler again, but it found the
// subscription recorded and published nothing, so the grant was lost for
// good. A new subscription now carries `activationPending` until its
// conversion and grants are published, and an activation that finds it set
// publishes them (design/stories/keep/002-stripe-webhook-handling.md).

const BOUND_MS = 50
const PLAN_ROLES = [{ application: 'demo-app', role: 'member' }, { application: 'demo-app', role: 'billing-admin' }]
const SCOPE = { account: 'acct_partial' }

const CHECKOUT = JSON.stringify({
  id: 'evt_partial_checkout',
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_partial', customer: 'cus_partial', subscription: 'sub_partial' } },
})

function subscriptionEvent(id: string, type: string, status: string) {
  return JSON.stringify({
    id,
    type,
    data: {
      object: {
        id: 'sub_partial',
        customer: 'cus_partial',
        status,
        items: { data: [{ price: { id: 'price_basic' }, current_period_end: 1_700_000_000 }] },
        metadata: { scope: JSON.stringify(SCOPE) },
      },
    },
  })
}

describe('stripe webhook -- an activation cut off after subscription.create', () => {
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
    t.stripeState.subscriptions.set('sub_partial', {
      id: 'sub_partial',
      customer: 'cus_partial',
      status: 'active',
      currentPeriodEnd: 1_700_000_000,
      stripePriceId: 'price_basic',
      metadata: { scope: JSON.stringify(SCOPE) },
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

  function published(type: string) {
    return t.publisher.published.filter((e) => e.type === type)
  }

  async function subscription(): Promise<SubscriptionState> {
    const instance = await t.consequent.fetch('subscription', 'sub_partial')
    return instance!.state as unknown as SubscriptionState
  }

  // The first `subscription.create` lands, but its caller is never answered,
  // so the bound abandons it: one of the two readings of I-0069's instance.
  function abandonFirstCreate() {
    const original = t.consequent.handle.bind(t.consequent)
    let creates = 0
    vi.spyOn(t.consequent, 'handle').mockImplementation((id, topic, message) => {
      if (topic === 'subscription.create' && ++creates === 1) {
        void original(id, topic, message)
        return new Promise(() => {})
      }
      return original(id, topic, message)
    })
  }

  // The first entitlement sequence increment times out at its bound, after
  // `subscription.create` settled: the other reading of I-0069's instance.
  function timeOutFirstIncrement() {
    const sequences = t.app.sequences
    const next = sequences.next.bind(sequences)
    let calls = 0
    vi.spyOn(sequences, 'next').mockImplementation((tenant, scope) => {
      if (++calls === 1) return Promise.reject(new ConsequentCallTimeoutError('entitlementSequence.increment', BOUND_MS))
      return next(tenant, scope)
    })
  }

  // The first publish fails: a RabbitMQ error, not a stall, loses the grant the same way.
  function failFirstPublish() {
    const publisher = t.app.entitlements
    const publish = publisher.publish.bind(publisher)
    let calls = 0
    vi.spyOn(publisher, 'publish').mockImplementation((event) => {
      if (++calls === 1) return Promise.reject(new Error('channel closed'))
      return publish(event)
    })
  }

  const cutOffs = [
    { name: 'subscription.create is abandoned at the bound and lands late', arm: abandonFirstCreate },
    { name: 'the converted-to-paid sequence increment times out', arm: timeOutFirstIncrement },
    { name: 'the converted-to-paid publish fails', arm: failFirstPublish },
  ]

  it.each(cutOffs)('the redelivery publishes the conversion and every grant when $name', async ({ arm }) => {
    arm()

    const first = await post(CHECKOUT)
    expect(first.statusCode).toBe(500)
    expect(published('entitlement.role-granted')).toHaveLength(0)
    expect(published('entitlement.converted-to-paid')).toHaveLength(0)
    const recorded = await subscription()
    expect(recorded.createdAt).not.toBe('')
    expect(recorded.activationPending).toBe(true)

    const second = await post(CHECKOUT)
    expect(second.statusCode).toBe(200)
    expect(second.json()).toEqual({ received: true })

    expect(published('entitlement.converted-to-paid')).toHaveLength(1)
    const grants = published('entitlement.role-granted')
    expect(grants.map((e) => e.role)).toEqual([
      { name: 'member', scope: 'demo-app' },
      { name: 'billing-admin', scope: 'demo-app' },
    ])
    expect(grants.every((e) => JSON.stringify(e.scope) === JSON.stringify(SCOPE))).toBe(true)
    expect((await subscription()).activationPending).toBe(false)
    const subscriptions = await t.consequent.find('subscription', searchCriteria({ tenant: 'acme' }))
    expect(subscriptions).toHaveLength(1)
  }, 3000)

  it('publishes nothing for the paired customer.subscription.created once the activation went out', async () => {
    const first = await post(CHECKOUT)
    expect(first.statusCode).toBe(200)
    expect((await subscription()).activationPending).toBe(false)
    const after = t.publisher.published.length

    const paired = await post(subscriptionEvent('evt_partial_created', 'customer.subscription.created', 'active'))
    expect(paired.statusCode).toBe(200)
    expect(t.publisher.published).toHaveLength(after)
  })

  it('completes a cut-off activation on the paired customer.subscription.created', async () => {
    failFirstPublish()
    const first = await post(CHECKOUT)
    expect(first.statusCode).toBe(500)

    const paired = await post(subscriptionEvent('evt_partial_created', 'customer.subscription.created', 'active'))
    expect(paired.statusCode).toBe(200)
    expect(published('entitlement.converted-to-paid')).toHaveLength(1)
    expect(published('entitlement.role-granted')).toHaveLength(PLAN_ROLES.length)

    const redelivered = await post(CHECKOUT)
    expect(redelivered.statusCode).toBe(200)
    expect(published('entitlement.converted-to-paid')).toHaveLength(1)
    expect(published('entitlement.role-granted')).toHaveLength(PLAN_ROLES.length)
  })

  it('publishes nothing for a subscription recorded before the mark existed', async () => {
    failFirstPublish()
    const first = await post(CHECKOUT)
    expect(first.statusCode).toBe(500)

    // A record whose events predate `activationPending` has no such field.
    const fetch = t.consequent.fetch.bind(t.consequent)
    vi.spyOn(t.consequent, 'fetch').mockImplementation((async (type: string, id: string) => {
      const instance = await fetch(type, id)
      if (type !== 'subscription' || !instance) return instance
      const state = { ...(instance.state as unknown as SubscriptionState) }
      delete state.activationPending
      return { ...instance, state }
    }) as never)

    const second = await post(CHECKOUT)
    expect(second.statusCode).toBe(200)
    expect(published('entitlement.converted-to-paid')).toHaveLength(0)
    expect(published('entitlement.role-granted')).toHaveLength(0)
  })

  it('does not grant a degraded subscription again on a late activation', async () => {
    failFirstPublish()
    const first = await post(CHECKOUT)
    expect(first.statusCode).toBe(500)

    const deleted = await post(subscriptionEvent('evt_partial_deleted', 'customer.subscription.deleted', 'canceled'))
    expect(deleted.statusCode).toBe(200)
    const degraded = await subscription()
    expect(degraded.entitlement).toBe('degraded')
    expect(degraded.activationPending).toBe(true)

    const second = await post(CHECKOUT)
    expect(second.statusCode).toBe(200)
    expect(published('entitlement.converted-to-paid')).toHaveLength(0)
    expect(published('entitlement.role-granted')).toHaveLength(0)
  })
})
