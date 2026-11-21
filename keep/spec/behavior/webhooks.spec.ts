import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import buildTestApp, { type TestApp } from '../lib/test-app.js'
import { searchCriteria } from '../../src/lib/consequent-types.js'

// Behavior tier: the public HTTP contract for
// design/stories/keep/002-stripe-webhook-handling.md. Signature
// verification uses the fake Stripe client's sentinel scheme
// (`valid:<webhookSecret>`, spec/lib/fake-stripe-client.ts) -- proves
// keep's own dispatch logic, not Stripe's HMAC implementation.

function stripeEventPayload(type: string, object: Record<string, unknown>) {
  return JSON.stringify({ id: `evt_${Math.random().toString(36).slice(2)}`, type, data: { object } })
}

describe('stripe webhook handling -- API contract', () => {
  let t: TestApp
  let readHeaders: { authorization: string }
  let manageHeaders: { authorization: string }

  beforeEach(async () => {
    t = await buildTestApp()
    readHeaders = await t.headers({ permissions: ['billing:read'] })
    manageHeaders = await t.headers({ permissions: ['billing:manage'] })
    await t.stripeConfig.set('acme', { secretKey: 'sk_test_acme', webhookSecret: 'whsec_acme' })
    t.stripeState.prices.set('price_basic', { unitAmount: 1000, currency: 'usd', interval: 'month' })
    t.stripeState.prices.set('price_pro', { unitAmount: 5000, currency: 'usd', interval: 'month' })

    await t.app.inject({
      method: 'POST',
      url: '/tenants/acme/plan-mappings',
      headers: manageHeaders,
      payload: { stripePriceId: 'price_basic', name: 'Basic', grantedRoles: [{ application: 'demo-app', role: 'member' }], seatLimit: 5 },
    })
  })

  afterEach(async () => {
    // ADR 0109: no test publishes an event whose scope lacks an account or organization id.
    for (const event of t.publisher.published) {
      const scope = (event as { scope?: Record<string, unknown> }).scope ?? {}
      const id = scope.account ?? scope.organization
      expect(typeof id === 'string' && id !== '', `${event.type} published with scope ${JSON.stringify(scope)}`).toBe(true)
    }
    await t.app.close()
  })

  async function post(payload: string, signature = 'valid:whsec_acme') {
    return t.app.inject({
      method: 'POST',
      url: '/_authstar/webhooks/stripe',
      headers: { 'x-authstar-tenant-slug': 'acme', 'stripe-signature': signature, 'content-type': 'application/json' },
      payload,
    })
  }

  it('rejects a request with no tenant header at the schema level', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/_authstar/webhooks/stripe',
      headers: { 'stripe-signature': 'valid:whsec_acme', 'content-type': 'application/json' },
      payload: stripeEventPayload('account.updated', {}),
    })
    expect(response.statusCode).toBe(400)
  })

  it('rejects an unknown tenant (404) -- no stripe configuration to verify against', async () => {
    const response = await t.app.inject({
      method: 'POST',
      url: '/_authstar/webhooks/stripe',
      headers: { 'x-authstar-tenant-slug': 'unconfigured', 'stripe-signature': 'valid:whsec_acme', 'content-type': 'application/json' },
      payload: stripeEventPayload('account.updated', {}),
    })
    expect(response.statusCode).toBe(404)
  })

  it('rejects an invalid signature outright (400), never processed', async () => {
    const response = await post(stripeEventPayload('account.updated', {}), 'wrong-signature')
    expect(response.statusCode).toBe(400)
  })

  it('receives and ignores account.updated -- never applies, not an error', async () => {
    const response = await post(stripeEventPayload('account.updated', {}))
    expect(response.statusCode).toBe(200)
  })

  describe('customer.subscription.created', () => {
    it('creates customer + subscription, publishes converted-to-paid and one role-granted per role', async () => {
      const response = await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_1',
        customer: 'cus_1',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_1' }) },
      }))
      expect(response.statusCode).toBe(200)

      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_1', headers: readHeaders })
      expect(sub.statusCode).toBe(200)
      expect(sub.json().status).toBe('active')
      expect(sub.json().stripePriceId).toBe('price_basic')

      const customer = await t.app.inject({ method: 'GET', url: '/tenants/acme/accounts/acct_1/customer', headers: readHeaders })
      expect(customer.statusCode).toBe(200)
      expect(customer.json().stripeCustomerId).toBe('cus_1')

      const publishedTypes = t.publisher.published.map((e) => e.type)
      expect(publishedTypes).toContain('entitlement.converted-to-paid')
      expect(publishedTypes).toContain('entitlement.role-granted')
      // seatLimit is only meaningful for organization scope (ADR 0100,
      // ADR 0109) -- this subscription is account-scoped, so no
      // seat-limit-changed event, even though the plan mapping sets one.
      expect(publishedTypes).not.toContain('entitlement.seat-limit-changed')

      // Story 002: all events for one (tenant, scope) share one
      // monotonically-increasing sequence, not one per event type.
      const sequences = t.publisher.published.map((e) => e.sequence)
      expect(new Set(sequences).size).toBe(sequences.length)
      expect(sequences).toEqual([...sequences].sort((a, b) => a - b))
    })

    // Real Stripe webhook payloads (the API version this deployment is
    // pinned to) never set a top-level `current_period_end` on the
    // Subscription object -- it only lives on `items.data[0]`. This is the
    // shape `getSubscription` (stripe-client.ts) already normalizes for
    // `checkout.session.completed`; this proves the direct
    // `customer.subscription.created` path handles it too, rather than
    // throwing on `new Date(undefined * 1000)`.
    it('handles a real-shape payload with no top-level current_period_end', async () => {
      const response = await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_real_shape',
        customer: 'cus_real_shape',
        status: 'active',
        items: { data: [{ price: { id: 'price_basic' }, current_period_end: 1_700_000_000 }] },
        metadata: { scope: JSON.stringify({ account: 'acct_real_shape' }) },
      }))
      expect(response.statusCode).toBe(200)

      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_real_shape', headers: readHeaders })
      expect(sub.statusCode).toBe(200)
      expect(sub.json().currentPeriodEnd).toBe(new Date(1_700_000_000 * 1000).toISOString())

      const publishedTypes = t.publisher.published.map((e) => e.type)
      expect(publishedTypes).toContain('entitlement.role-granted')
    })

    it('publishes no seat-limit-changed for an account-scoped subscription -- an individual has no seats', async () => {
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_seat',
        customer: 'cus_seat',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_seat' }) },
      }))

      expect(t.publisher.published.some((e) => e.type === 'entitlement.role-granted')).toBe(true)
      expect(t.publisher.published.find((e) => e.type === 'entitlement.seat-limit-changed')).toBeUndefined()
    })

    // ADR 0109: the `{tenant}` scope is retired, with no fallback to it.
    it.each([
      ['a tenant scope', { scope: JSON.stringify({ tenant: 'acme' }) }],
      ['no scope', undefined],
    ])('records nothing and publishes nothing for a subscription with %s in its metadata', async (_label, metadata) => {
      const response = await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_unscoped',
        customer: 'cus_unscoped',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata,
      }))
      expect(response.statusCode).toBe(200)

      expect(t.publisher.published).toHaveLength(0)
      const subscriptions = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions', headers: readHeaders })
      expect(subscriptions.json()).toHaveLength(0)
      const customers = await t.consequent.find('customer', searchCriteria({ tenant: 'acme' }))
      expect(customers).toHaveLength(0)
    })

    it('takes the scope of the customer keep already knows when the metadata has none', async () => {
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_known_1',
        customer: 'cus_known',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_known' }) },
      }))
      t.publisher.published.length = 0

      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_known_2',
        customer: 'cus_known',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
      }))

      const granted = t.publisher.published.filter((e) => e.type === 'entitlement.role-granted')
      expect(granted).toHaveLength(1)
      expect((granted[0] as unknown as { scope: { account: string } }).scope.account).toBe('acct_known')
    })

    // design/adrs/0101-api-keys.md.
    it('publishes api-key-limit-changed/api-key-rate-limit-changed for an ACCOUNT-scoped subscription -- unlike seatLimit, {account} scope is meaningful here', async () => {
      await t.app.inject({
        method: 'POST',
        url: '/tenants/acme/plan-mappings',
        headers: manageHeaders,
        payload: {
          stripePriceId: 'price_pro',
          name: 'Pro',
          apiKeyLimit: 5,
          apiKeyRateLimit: { requestsPerMinute: 60, burst: 10 },
        },
      })

      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_apikey_account',
        customer: 'cus_apikey_account',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_pro' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_apikey' }) },
      }))

      const limitEvent = t.publisher.published.find((e) => e.type === 'entitlement.api-key-limit-changed')
      expect(limitEvent).toBeDefined()
      expect(limitEvent).toMatchObject({ scope: { account: 'acct_apikey' }, apiKeyLimit: 5 })

      const rateLimitEvent = t.publisher.published.find((e) => e.type === 'entitlement.api-key-rate-limit-changed')
      expect(rateLimitEvent).toBeDefined()
      expect(rateLimitEvent).toMatchObject({
        scope: { account: 'acct_apikey' },
        apiKeyRateLimit: { requestsPerMinute: 60, burst: 10 },
      })
    })

    it('publishes neither api-key event when the plan mapping never set them (null-is-silent, same convention as seatLimit)', async () => {
      // beforeEach's "Basic" mapping (price_basic) sets seatLimit but never apiKeyLimit/apiKeyRateLimit.
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_no_api_key_fields',
        customer: 'cus_no_api_key_fields',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_plain' }) },
      }))

      const publishedTypes = t.publisher.published.map((e) => e.type)
      expect(publishedTypes).not.toContain('entitlement.api-key-limit-changed')
      expect(publishedTypes).not.toContain('entitlement.api-key-rate-limit-changed')
    })

    it('is idempotent against a redelivered event for the same subscription id', async () => {
      const payload = stripeEventPayload('customer.subscription.created', {
        id: 'sub_2',
        customer: 'cus_2',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_2' }) },
      })
      await post(payload)
      const publishedAfterFirst = t.publisher.published.length
      expect(publishedAfterFirst).toBeGreaterThan(0)
      const redelivery = await post(payload)
      expect(redelivery.statusCode).toBe(200)

      const list = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions', headers: readHeaders })
      expect(list.json().filter((s: { stripeSubscriptionId: string }) => s.stripeSubscriptionId === 'sub_2')).toHaveLength(1)
      // The redelivery publishes nothing: no second converted-to-paid or role-granted.
      expect(t.publisher.published).toHaveLength(publishedAfterFirst)
    })

    it('converts an in-progress trial for the same scope', async () => {
      const trial = await t.app.inject({
        method: 'POST',
        url: '/tenants/acme/trials',
        headers: manageHeaders,
        payload: { scope: { account: 'acct_3' }, expiresAt: new Date(Date.now() + 86_400_000).toISOString() },
      })
      const trialId = trial.json().id

      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_3',
        customer: 'cus_3',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_3' }) },
      }))

      const updatedTrial = await t.app.inject({ method: 'GET', url: `/tenants/acme/trials/${trialId}`, headers: manageHeaders })
      expect(updatedTrial.json().status).toBe('converted')
    })
  })

  // ADR 0100: an organization-scoped subscription publishes straight to the
  // organization itself -- no fan-out to its members, no manager-cache
  // lookup (that whole mechanism, ADR 0098, is retired). This is what keeps
  // org-purchased entitlement off any individual member's own
  // account.roles -- tower's entitlement-consumer.ts appends it to
  // organization.grantedRoles instead.
  describe('organization-scoped subscription activation (ADR 0100)', () => {
    it('publishes role-granted/converted-to-paid/seat-limit-changed with organization scope, no fan-out', async () => {
      const response = await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_org_1',
        customer: 'cus_org_1',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ organization: 'org_1' }) },
      }))
      expect(response.statusCode).toBe(200)

      const roleGrants = t.publisher.published.filter((e) => e.type === 'entitlement.role-granted')
      expect(roleGrants).toHaveLength(1)
      expect((roleGrants[0] as unknown as { scope: { organization: string } }).scope.organization).toBe('org_1')

      const convertedToPaid = t.publisher.published.filter((e) => e.type === 'entitlement.converted-to-paid')
      expect(convertedToPaid).toHaveLength(1)
      expect((convertedToPaid[0] as unknown as { scope: { organization: string } }).scope.organization).toBe('org_1')

      const seatEvent = t.publisher.published.find((e) => e.type === 'entitlement.seat-limit-changed')
      expect(seatEvent).toBeDefined()
      expect((seatEvent as unknown as { scope: { organization: string } }).scope.organization).toBe('org_1')
      expect((seatEvent as { seatLimit: number }).seatLimit).toBe(5)
    })

    it('revokes with organization scope on cancellation', async () => {
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_org_3',
        customer: 'cus_org_3',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ organization: 'org_3' }) },
      }))

      const response = await post(stripeEventPayload('customer.subscription.deleted', {
        id: 'sub_org_3',
        customer: 'cus_org_3',
        status: 'canceled',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
      }))
      expect(response.statusCode).toBe(200)

      const revoked = t.publisher.published.filter((e) => e.type === 'entitlement.role-revoked')
      expect(revoked).toHaveLength(1)
      expect((revoked[0] as unknown as { scope: { organization: string } }).scope.organization).toBe('org_3')
    })
  })

  describe('checkout.session.completed', () => {
    it('retrieves the full subscription via the Stripe client and processes it the same as customer.subscription.created', async () => {
      t.stripeState.subscriptions.set('sub_cs_1', {
        id: 'sub_cs_1',
        customer: 'cus_cs_1',
        status: 'active',
        currentPeriodEnd: 1_700_000_000,
        stripePriceId: 'price_basic',
        metadata: { scope: JSON.stringify({ account: 'acct_cs_1' }) },
      })

      const response = await post(stripeEventPayload('checkout.session.completed', {
        id: 'cs_1',
        customer: 'cus_cs_1',
        subscription: 'sub_cs_1',
      }))
      expect(response.statusCode).toBe(200)

      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_cs_1', headers: readHeaders })
      expect(sub.statusCode).toBe(200)
      expect(sub.json().stripePriceId).toBe('price_basic')
      // The normalized summary's period end is stored as it is, not re-wrapped.
      expect(sub.json().currentPeriodEnd).toBe(new Date(1_700_000_000 * 1000).toISOString())
    })
  })

  describe('subscription status mirrors Stripe (ADR 0107)', () => {
    async function createActive(id: string, account: string) {
      await post(stripeEventPayload('customer.subscription.created', {
        id,
        customer: `cus_${id}`,
        status: 'active',
        items: { data: [{ price: { id: 'price_basic' }, current_period_end: 1_700_000_000 }] },
        metadata: { scope: JSON.stringify({ account }) },
      }))
      t.publisher.published.length = 0
    }

    async function sendUpdated(id: string, status: string) {
      return post(stripeEventPayload('customer.subscription.updated', {
        id,
        customer: `cus_${id}`,
        status,
        items: { data: [{ price: { id: 'price_basic' }, current_period_end: 1_700_100_000 }] },
      }))
    }

    async function storedStatus(id: string) {
      const sub = await t.app.inject({ method: 'GET', url: `/tenants/acme/subscriptions/${id}`, headers: readHeaders })
      return sub.json().status as string
    }

    const statuses = ['incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused']

    for (const status of statuses) {
      it(`stores ${status} when customer.subscription.updated sends it`, async () => {
        await createActive(`sub_status_${status}`, `acct_status_${status}`)
        const response = await sendUpdated(`sub_status_${status}`, status)
        expect(response.statusCode).toBe(200)
        expect(await storedStatus(`sub_status_${status}`)).toBe(status)
      })
    }

    it('a status-only update to past_due stores past_due and publishes nothing', async () => {
      await createActive('sub_past_due', 'acct_past_due')
      const response = await sendUpdated('sub_past_due', 'past_due')
      expect(response.statusCode).toBe(200)
      expect(await storedStatus('sub_past_due')).toBe('past_due')
      expect(t.publisher.published).toHaveLength(0)
    })

    it('refuses a status outside Stripe\'s set: stores nothing, publishes nothing, still answers 200', async () => {
      await createActive('sub_unknown', 'acct_unknown')
      const response = await sendUpdated('sub_unknown', 'not_a_stripe_status')
      expect(response.statusCode).toBe(200)
      expect(await storedStatus('sub_unknown')).toBe('active')
      expect(t.publisher.published).toHaveLength(0)
    })

    it('does not record a new subscription whose status is outside Stripe\'s set', async () => {
      const response = await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_unknown_new',
        customer: 'cus_unknown_new',
        status: 'not_a_stripe_status',
        items: { data: [{ price: { id: 'price_basic' }, current_period_end: 1_700_000_000 }] },
        metadata: { scope: JSON.stringify({ account: 'acct_unknown_new' }) },
      }))
      expect(response.statusCode).toBe(200)
      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_unknown_new', headers: readHeaders })
      expect(sub.statusCode).toBe(404)
      expect(t.publisher.published).toHaveLength(0)
    })
  })

  describe('customer.subscription.updated', () => {
    it('publishes the granted/revoked role delta between the old and new plan, not a full re-grant', async () => {
      await t.app.inject({
        method: 'POST',
        url: '/tenants/acme/plan-mappings',
        headers: manageHeaders,
        payload: { stripePriceId: 'price_pro', name: 'Pro', grantedRoles: [{ application: 'demo-app', role: 'admin' }] },
      })

      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_4',
        customer: 'cus_4',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_4' }) },
      }))
      t.publisher.published.length = 0 // only care about the upgrade's own events below

      await post(stripeEventPayload('customer.subscription.updated', {
        id: 'sub_4',
        customer: 'cus_4',
        status: 'active',
        current_period_end: 1_700_100_000,
        items: { data: [{ price: { id: 'price_pro' } }] },
      }))

      const granted = t.publisher.published.filter((e) => e.type === 'entitlement.role-granted')
      const revoked = t.publisher.published.filter((e) => e.type === 'entitlement.role-revoked')
      expect(granted).toHaveLength(1)
      expect((granted[0] as { role: { name: string } }).role.name).toBe('admin')
      expect(revoked).toHaveLength(1)
      expect((revoked[0] as { role: { name: string } }).role.name).toBe('member')

      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_4', headers: readHeaders })
      expect(sub.json().stripePriceId).toBe('price_pro')
    })
  })

  describe('customer.subscription.deleted', () => {
    it('cancels the subscription and revokes every role the plan granted', async () => {
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_5',
        customer: 'cus_5',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_5' }) },
      }))
      t.publisher.published.length = 0

      const response = await post(stripeEventPayload('customer.subscription.deleted', {
        id: 'sub_5',
        customer: 'cus_5',
        status: 'canceled',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
      }))
      expect(response.statusCode).toBe(200)

      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_5', headers: readHeaders })
      expect(sub.json().status).toBe('canceled')

      const revoked = t.publisher.published.filter((e) => e.type === 'entitlement.role-revoked')
      expect(revoked).toHaveLength(1)
    })
  })

  describe('customer.subscription.paused / .resumed', () => {
    it('revokes granted roles on pause, without touching price or canceling the subscription', async () => {
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_pause_1',
        customer: 'cus_pause_1',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_pause_1' }) },
      }))
      t.publisher.published.length = 0

      const response = await post(stripeEventPayload('customer.subscription.paused', {
        id: 'sub_pause_1',
        customer: 'cus_pause_1',
        status: 'paused',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
      }))
      expect(response.statusCode).toBe(200)

      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_pause_1', headers: readHeaders })
      expect(sub.json().status).toBe('paused')
      expect(sub.json().stripePriceId).toBe('price_basic')

      const revoked = t.publisher.published.filter((e) => e.type === 'entitlement.role-revoked')
      expect(revoked).toHaveLength(1)
      expect((revoked[0] as { role: { name: string } }).role.name).toBe('member')
    })

    it('re-grants roles on resume', async () => {
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_resume_1',
        customer: 'cus_resume_1',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_resume_1' }) },
      }))
      await post(stripeEventPayload('customer.subscription.paused', {
        id: 'sub_resume_1',
        customer: 'cus_resume_1',
        status: 'paused',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
      }))
      t.publisher.published.length = 0

      const response = await post(stripeEventPayload('customer.subscription.resumed', {
        id: 'sub_resume_1',
        customer: 'cus_resume_1',
        status: 'active',
        current_period_end: 1_700_200_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
      }))
      expect(response.statusCode).toBe(200)

      const sub = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions/sub_resume_1', headers: readHeaders })
      expect(sub.json().status).toBe('active')

      const granted = t.publisher.published.filter((e) => e.type === 'entitlement.role-granted')
      expect(granted).toHaveLength(1)
      expect((granted[0] as { role: { name: string } }).role.name).toBe('member')
    })
  })

  describe('charge.refunded', () => {
    it('creates a refund record and publishes no entitlement event -- visibility only', async () => {
      const response = await post(stripeEventPayload('charge.refunded', {
        id: 'ch_1',
        customer: 'cus_6',
        refunds: { data: [{ id: 're_1', amount: 500, currency: 'usd', reason: 'requested_by_customer', created: 1_700_000_000 }] },
        metadata: { scope: JSON.stringify({ account: 'acct_6' }) },
      }))
      expect(response.statusCode).toBe(200)

      const refunds = await t.app.inject({ method: 'GET', url: '/tenants/acme/refunds', headers: readHeaders })
      expect(refunds.json()).toHaveLength(1)
      expect(refunds.json()[0].stripeRefundId).toBe('re_1')
      expect(refunds.json()[0].amount).toBe(500)
      expect(refunds.json()[0].scope).toEqual({ account: 'acct_6' })

      expect(t.publisher.published).toHaveLength(0)
    })

    // ADR 0109: no `{tenant}` fallback; the refund stays visible with no scope.
    it('records a refund whose charge has no account or organization scope with a null scope', async () => {
      await post(stripeEventPayload('charge.refunded', {
        id: 'ch_tenant',
        customer: 'cus_unknown',
        refunds: { data: [{ id: 're_tenant', amount: 300, currency: 'usd', reason: null, created: 1_700_000_000 }] },
        metadata: { scope: JSON.stringify({ tenant: 'acme' }) },
      }))

      const refunds = await t.app.inject({ method: 'GET', url: '/tenants/acme/refunds', headers: readHeaders })
      expect(refunds.json()).toHaveLength(1)
      expect(refunds.json()[0].scope).toBeNull()
      expect(t.publisher.published).toHaveLength(0)
    })
  })

  describe('charge.dispute.created / charge.dispute.closed', () => {
    it('creates a dispute, degrades roles, then restores them when the dispute is won', async () => {
      await post(stripeEventPayload('customer.subscription.created', {
        id: 'sub_7',
        customer: 'cus_7',
        status: 'active',
        current_period_end: 1_700_000_000,
        items: { data: [{ price: { id: 'price_basic' } }] },
        metadata: { scope: JSON.stringify({ account: 'acct_7' }) },
      }))
      t.publisher.published.length = 0
      // ADR 0107: the dispute reaches its scope through the charge's customer.
      t.stripeState.charges.set('ch_2', { id: 'ch_2', customer: 'cus_7' })

      const created = await post(stripeEventPayload('charge.dispute.created', {
        id: 'dp_1',
        charge: 'ch_2',
        amount: 1000,
        currency: 'usd',
        reason: 'fraudulent',
        status: 'needs_response',
      }))
      expect(created.statusCode).toBe(200)

      const dispute = await t.app.inject({ method: 'GET', url: '/tenants/acme/disputes', headers: readHeaders })
      expect(dispute.json()[0].status).toBe('needs_response')
      expect(t.publisher.published.filter((e) => e.type === 'entitlement.role-revoked')).toHaveLength(1)

      const closed = await post(stripeEventPayload('charge.dispute.closed', {
        id: 'dp_1',
        charge: 'ch_2',
        amount: 1000,
        currency: 'usd',
        reason: 'fraudulent',
        status: 'won',
      }))
      expect(closed.statusCode).toBe(200)

      const disputeAfter = await t.app.inject({ method: 'GET', url: '/tenants/acme/disputes', headers: readHeaders })
      expect(disputeAfter.json()[0].status).toBe('won')
      expect(t.publisher.published.filter((e) => e.type === 'entitlement.role-granted')).toHaveLength(1)
    })

    it('a lost dispute updates the record only -- no entitlement action', async () => {
      t.stripeState.charges.set('ch_3', { id: 'ch_3', customer: null })
      await post(stripeEventPayload('charge.dispute.created', {
        id: 'dp_2',
        charge: 'ch_3',
        amount: 750,
        currency: 'usd',
        reason: 'fraudulent',
        status: 'needs_response',
      }))
      t.publisher.published.length = 0

      await post(stripeEventPayload('charge.dispute.closed', {
        id: 'dp_2',
        charge: 'ch_3',
        amount: 750,
        currency: 'usd',
        reason: 'fraudulent',
        status: 'lost',
      }))

      const dispute = await t.app.inject({ method: 'GET', url: '/tenants/acme/disputes', headers: readHeaders })
      expect(dispute.json().find((d: { stripeDisputeId: string }) => d.stripeDisputeId === 'dp_2').status).toBe('lost')
      expect(t.publisher.published).toHaveLength(0)
    })

    // ADR 0107, ADR 0109: a dispute whose charge's customer keep has no record of
    // is recorded, with a null scope, and degrades nothing -- whatever its metadata says.
    it('records a dispute on an unknown customer with a null scope and publishes nothing', async () => {
      t.stripeState.charges.set('ch_tenant', { id: 'ch_tenant', customer: 'cus_unknown' })
      const response = await post(stripeEventPayload('charge.dispute.created', {
        id: 'dp_tenant',
        charge: 'ch_tenant',
        amount: 750,
        currency: 'usd',
        reason: 'fraudulent',
        status: 'needs_response',
        metadata: { scope: JSON.stringify({ account: 'acct_7' }) },
      }))
      expect(response.statusCode).toBe(200)

      const disputes = await t.app.inject({ method: 'GET', url: '/tenants/acme/disputes', headers: readHeaders })
      expect(disputes.json().find((d: { stripeDisputeId: string }) => d.stripeDisputeId === 'dp_tenant').scope).toBeNull()
      expect(t.publisher.published).toHaveLength(0)
    })
  })
})
