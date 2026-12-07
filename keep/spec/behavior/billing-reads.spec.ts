import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import buildTestApp, { type TestApp } from '../lib/test-app.js'

// Behavior tier: design/stories/keep/003-plan-mappings-checkout-and-billing-reads.md
// ("Read-only billing surfaces"). Every route here is entirely webhook/
// event-sourced-populated -- these tests seed state directly via
// `consequent.handle()` (no admin write routes exist for any of these
// actors) and assert the read surface's contract.

describe('billing read surfaces -- API contract', () => {
  let t: TestApp

  beforeEach(async () => {
    t = await buildTestApp()
  })

  afterEach(async () => {
    await t.app.close()
  })

  describe('GET /tenants/:tenantSlug/customer (retired, ADR-0114)', () => {
    it('answers 404 even with an account-scoped customer on file -- the tenant-scoped read is gone', async () => {
      const headers = await t.headers({ permissions: ['billing:read'] })
      await t.consequent.handle('cust_1', 'customer.create', { id: 'cust_1', tenant: 'acme', scope: { account: 'acct_1' }, stripeCustomerId: 'cus_1' })

      expect(t.app.hasRoute({ method: 'GET', url: '/tenants/:tenantSlug/customer' })).toBe(false)
      const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/customer', headers })
      expect(response.statusCode).toBe(404)
    })
  })

  describe('GET /tenants/:tenantSlug/accounts/:accountId/customer', () => {
    it('returns the account-scoped customer', async () => {
      const headers = await t.headers({ permissions: ['billing:read'] })
      await t.consequent.handle('cust_2', 'customer.create', { id: 'cust_2', tenant: 'acme', scope: { account: 'acct_1' }, stripeCustomerId: 'cus_2' })

      const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/accounts/acct_1/customer', headers })
      expect(response.statusCode).toBe(200)
      expect(response.json().stripeCustomerId).toBe('cus_2')

      const wrongAccount = await t.app.inject({ method: 'GET', url: '/tenants/acme/accounts/nonexistent/customer', headers })
      expect(wrongAccount.statusCode).toBe(404)
    })
  })

  describe('GET /tenants/:tenantSlug/subscriptions', () => {
    it('lists subscriptions for the tenant only', async () => {
      const headers = await t.headers({ permissions: ['billing:read'] })
      await t.consequent.handle('sub_1', 'subscription.create', {
        stripeSubscriptionId: 'sub_1', tenant: 'acme', scope: { account: 'acct_1' },
        stripePriceId: 'price_1', status: 'active', currentPeriodEnd: '2026-01-01T00:00:00.000Z',
      })
      await t.consequent.handle('sub_2', 'subscription.create', {
        stripeSubscriptionId: 'sub_2', tenant: 'other', scope: { account: 'acct_1' },
        stripePriceId: 'price_1', status: 'active', currentPeriodEnd: '2026-01-01T00:00:00.000Z',
      })

      const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions', headers })
      const body = response.json()
      expect(body).toHaveLength(1)
      expect(body[0].stripeSubscriptionId).toBe('sub_1')
    })
  })

  describe('GET /tenants/:tenantSlug/subscriptions/:id', () => {
    it('returns 404 for another tenant\'s subscription id on the caller\'s own route (404, not 403)', async () => {
      const headers = await t.headers({ tenant: 'other', permissions: ['billing:read'] })
      await t.consequent.handle('sub_3', 'subscription.create', {
        stripeSubscriptionId: 'sub_3', tenant: 'acme', scope: { account: 'acct_1' },
        stripePriceId: 'price_1', status: 'active', currentPeriodEnd: '2026-01-01T00:00:00.000Z',
      })

      const response = await t.app.inject({ method: 'GET', url: '/tenants/other/subscriptions/sub_3', headers })
      expect(response.statusCode).toBe(404)
    })
  })

  describe('GET /tenants/:tenantSlug/refunds and /disputes', () => {
    it('lists refunds and disputes, read-only, scoped to the tenant', async () => {
      const headers = await t.headers({ permissions: ['billing:read'] })
      await t.consequent.handle('re_1', 'refund.create', {
        stripeRefundId: 're_1', tenant: 'acme', scope: { account: 'acct_1' },
        stripeChargeId: 'ch_1', amount: 500, currency: 'usd', reason: 'requested_by_customer', refundedAt: '2026-01-01T00:00:00.000Z',
      })
      await t.consequent.handle('dp_1', 'dispute.create', {
        stripeDisputeId: 'dp_1', tenant: 'acme', scope: { organization: 'org_1' },
        stripeChargeId: 'ch_2', amount: 750, currency: 'usd', reason: 'fraudulent',
      })

      const refunds = await t.app.inject({ method: 'GET', url: '/tenants/acme/refunds', headers })
      expect(refunds.json()).toHaveLength(1)

      const disputes = await t.app.inject({ method: 'GET', url: '/tenants/acme/disputes', headers })
      expect(disputes.json()).toHaveLength(1)
      expect(disputes.json()[0].status).toBe('needs_response')
    })
  })

  describe('GET /tenants/:tenantSlug/revenue-summary', () => {
    it('computes MRR from active subscriptions using cached plan-mapping pricing, normalizing yearly to monthly', async () => {
      const manageHeaders = await t.headers({ permissions: ['billing:manage'] })
      const readHeaders = await t.headers({ permissions: ['billing:read'] })
      t.stripeState.prices.set('price_monthly', { unitAmount: 1000, currency: 'usd', interval: 'month' })
      t.stripeState.prices.set('price_yearly', { unitAmount: 12000, currency: 'usd', interval: 'year' })
      await t.stripeConfig.set('acme', { secretKey: 'sk_test', webhookSecret: 'whsec_test' })

      const monthly = (await t.app.inject({
        method: 'POST', url: '/tenants/acme/plan-mappings', headers: manageHeaders, payload: { stripePriceId: 'price_monthly', name: 'Monthly' },
      })).json()
      const yearly = (await t.app.inject({
        method: 'POST', url: '/tenants/acme/plan-mappings', headers: manageHeaders, payload: { stripePriceId: 'price_yearly', name: 'Yearly' },
      })).json()

      await t.consequent.handle('sub_a', 'subscription.create', {
        stripeSubscriptionId: 'sub_a', tenant: 'acme', scope: { account: 'acct_a' },
        stripePriceId: monthly.stripePriceId, status: 'active', currentPeriodEnd: '2026-01-01T00:00:00.000Z',
      })
      await t.consequent.handle('sub_b', 'subscription.create', {
        stripeSubscriptionId: 'sub_b', tenant: 'acme', scope: { account: 'acct_b' },
        stripePriceId: yearly.stripePriceId, status: 'active', currentPeriodEnd: '2026-01-01T00:00:00.000Z',
      })
      await t.consequent.handle('sub_c', 'subscription.create', {
        stripeSubscriptionId: 'sub_c', tenant: 'acme', scope: { account: 'acct_c' },
        stripePriceId: monthly.stripePriceId, status: 'canceled', currentPeriodEnd: '2026-01-01T00:00:00.000Z',
      })

      const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/revenue-summary', headers: readHeaders })
      expect(response.statusCode).toBe(200)
      const body = response.json()

      // 1000 (monthly, active) + 12000/12=1000 (yearly, active) = 2000; the
      // canceled subscription contributes nothing to MRR.
      expect(body.mrr).toBe(2000)
      expect(body.activeCount).toBe(2)
      expect(body.byStatus).toEqual({ active: 2, canceled: 1 })
    })
  })

  it('rejects with 403 for billing:manage alone -- these reads need billing:read specifically (Story 007)', async () => {
    const headers = await t.headers({ permissions: ['billing:manage'] })
    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/accounts/acct_1/customer', headers })
    expect(response.statusCode).toBe(403)
  })

  it('rejects with 403 when no bearer token is presented', async () => {
    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/subscriptions' })
    expect(response.statusCode).toBe(403)
  })
})
