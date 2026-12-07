import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import buildTestApp, { type TestApp } from '../lib/test-app.js'
import type { InternalTokenOverrides } from '../lib/internal-jwt.js'

// Behavior tier: I-0005 (S-0095). Keep verifies the internal JWT with the key
// of the tenant its protected header names (ADR-0089), so a token for one
// tenant must not act on another tenant's routes. Every token here is for
// `acme` and holds the grant, membership, or account its route asks for, so
// the tenant is the only reason to refuse it on `globex`'s route. Each route
// family that reads `request.authstar` is covered once; the same token on
// `acme`'s route is the control.

const tenants = ['acme', 'globex'] as const
type Tenant = typeof tenants[number]

interface Case {
  name: string
  method: 'GET' | 'POST'
  url(tenant: Tenant): string
  token: InternalTokenOverrides
  payload?(tenant: Tenant): Record<string, unknown>
}

describe('a token for one tenant on another tenant\'s routes (I-0005)', () => {
  let t: TestApp
  const mappingIds = new Map<Tenant, string>()

  beforeEach(async () => {
    t = await buildTestApp()
    t.stripeState.prices.set('price_basic', { unitAmount: 1000, currency: 'usd', interval: 'month' })
    for (const tenant of tenants) {
      const secretKey = `sk_test_${tenant}`
      await t.stripeConfig.set(tenant, { secretKey, webhookSecret: `whsec_${tenant}` })
      t.stripeState.priceListings.set(secretKey, [{
        id: 'price_basic',
        productName: 'Basic',
        unitAmount: 1000,
        currency: 'usd',
        interval: 'month',
        active: true,
        productActive: true,
      }])

      const ownHeaders = await t.headers({ tenant, permissions: ['billing:manage'] })
      const created = await t.app.inject({
        method: 'POST',
        url: `/tenants/${tenant}/plan-mappings`,
        headers: ownHeaders,
        payload: { stripePriceId: 'price_basic', name: 'Basic' },
      })
      expect(created.statusCode).toBe(201)
      mappingIds.set(tenant, created.json().id)

      await t.consequent.handle(`cust_org_${tenant}`, 'customer.create', {
        id: `cust_org_${tenant}`,
        tenant,
        scope: { organization: 'org-1' },
        stripeCustomerId: `cus_org_${tenant}`,
      })
      await t.consequent.handle(`cust_acct_${tenant}`, 'customer.create', {
        id: `cust_acct_${tenant}`,
        tenant,
        scope: { account: 'acct_1' },
        stripeCustomerId: `cus_acct_${tenant}`,
      })
    }
  })

  afterEach(async () => {
    await t.app.close()
  })

  const cases: Case[] = [
    {
      name: 'requirePermission(billing:manage): GET stripe-prices',
      method: 'GET',
      url: (tenant) => `/tenants/${tenant}/stripe-prices`,
      token: { permissions: ['billing:manage'] },
    },
    {
      name: 'requirePermission(billing:read): GET subscriptions',
      method: 'GET',
      url: (tenant) => `/tenants/${tenant}/subscriptions`,
      token: { permissions: ['billing:read'] },
    },
    {
      name: 'requirePermission(applications:manage): GET usage-credentials',
      method: 'GET',
      url: (tenant) => `/tenants/${tenant}/applications/demo-app/usage-credentials`,
      token: { permissions: ['applications:manage'] },
    },
    {
      name: 'requireOrganizationAccess: POST organization portal-sessions',
      method: 'POST',
      url: (tenant) => `/tenants/${tenant}/organizations/org-1/portal-sessions`,
      token: { organizationMemberships: [{ organizationId: 'org-1', roles: ['member', 'billingAdmin'] }] },
      payload: () => ({ returnUrl: 'https://example.com/account' }),
    },
    {
      name: 'self-action: POST account portal-sessions',
      method: 'POST',
      url: (tenant) => `/tenants/${tenant}/accounts/acct_1/portal-sessions`,
      token: { accountId: 'acct_1' },
      payload: () => ({ returnUrl: 'https://example.com/account' }),
    },
    {
      name: 'self-action: POST checkout-sessions for the caller\'s own account',
      method: 'POST',
      url: (tenant) => `/tenants/${tenant}/checkout-sessions`,
      token: { accountId: 'acct_1' },
      payload: (tenant) => ({
        planMappingId: mappingIds.get(tenant),
        scope: { account: 'acct_1' },
        successUrl: 'https://example.com/success',
        cancelUrl: 'https://example.com/cancel',
      }),
    },
    {
      name: 'billing:manage: GET plan-mappings',
      method: 'GET',
      url: (tenant) => `/tenants/${tenant}/plan-mappings`,
      token: { permissions: ['billing:manage'] },
    },
  ]

  async function send(c: Case, tenant: Tenant) {
    const headers = await t.headers({ ...c.token, tenant: 'acme' })
    return t.app.inject({ method: c.method, url: c.url(tenant), headers, payload: c.payload?.(tenant) })
  }

  for (const c of cases) {
    it(`refuses an acme token on globex's route with 403 -- ${c.name}`, async () => {
      const response = await send(c, 'globex')
      expect(response.statusCode).toBe(403)
      expect(response.json()).toEqual({ error: 'forbidden' })
    })

    it(`admits the same acme token on acme's route -- ${c.name}`, async () => {
      const response = await send(c, 'acme')
      expect(response.statusCode).toBeLessThan(300)
    })
  }
})
