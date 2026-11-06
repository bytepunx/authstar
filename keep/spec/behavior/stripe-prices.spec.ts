import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import buildTestApp, { type TestApp } from '../lib/test-app.js'
import type { FakePriceListing } from '../lib/fake-stripe-client.js'

// Behavior tier: design/adrs/0110 -- GET /tenants/{tenantSlug}/stripe-prices
// lists the tenant's active Stripe prices, read with the tenant's own key.

function listing(overrides: Partial<FakePriceListing> = {}): FakePriceListing {
  return {
    id: 'price_pro_monthly',
    productName: 'Pro',
    unitAmount: 1200,
    currency: 'usd',
    interval: 'month',
    active: true,
    productActive: true,
    ...overrides,
  }
}

describe('stripe-prices -- API contract', () => {
  let t: TestApp

  beforeEach(async () => {
    t = await buildTestApp()
  })

  afterEach(async () => {
    await t.app.close()
  })

  it('lists the active prices of active products with their product name, amount, currency, and interval', async () => {
    await t.stripeConfig.set('acme', { secretKey: 'sk_test_acme', webhookSecret: 'whsec_acme' })
    t.stripeState.priceListings.set('sk_test_acme', [
      listing(),
      listing({ id: 'price_setup', productName: 'Setup', unitAmount: 5000, interval: null }),
      listing({ id: 'price_retired', active: false }),
      listing({ id: 'price_archived_product', productName: 'Legacy', productActive: false }),
    ])
    const headers = await t.headers({ permissions: ['billing:manage'] })

    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/stripe-prices', headers })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual([
      { id: 'price_pro_monthly', productName: 'Pro', unitAmount: 1200, currency: 'usd', interval: 'month' },
      { id: 'price_setup', productName: 'Setup', unitAmount: 5000, currency: 'usd', interval: null },
    ])
  })

  it('never returns the secret key', async () => {
    await t.stripeConfig.set('acme', { secretKey: 'sk_test_acme', webhookSecret: 'whsec_acme' })
    t.stripeState.priceListings.set('sk_test_acme', [listing()])
    const headers = await t.headers({ permissions: ['billing:manage'] })

    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/stripe-prices', headers })

    expect(response.body).not.toContain('sk_test_acme')
  })

  it('rejects with 403 when no bearer token is presented', async () => {
    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/stripe-prices' })
    expect(response.statusCode).toBe(403)
  })

  it('rejects with 403 when the token lacks billing:manage', async () => {
    const headers = await t.headers({ permissions: ['billing:read'] })
    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/stripe-prices', headers })
    expect(response.statusCode).toBe(403)
  })

  it('answers 409 when the tenant has no stripe configuration', async () => {
    const headers = await t.headers({ permissions: ['billing:manage'] })
    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/stripe-prices', headers })
    expect(response.statusCode).toBe(409)
    expect(response.json()).toEqual({ error: 'tenant has no stripe configuration' })
  })

  it('answers 502 when stripe refuses the tenant key', async () => {
    // No priceListings entry for this key -- the fake refuses it, as Stripe
    // refuses an unknown or revoked key.
    await t.stripeConfig.set('acme', { secretKey: 'sk_test_revoked', webhookSecret: 'whsec_acme' })
    const headers = await t.headers({ permissions: ['billing:manage'] })

    const response = await t.app.inject({ method: 'GET', url: '/tenants/acme/stripe-prices', headers })

    expect(response.statusCode).toBe(502)
    expect(response.body).not.toContain('sk_test_revoked')
  })

  it('reads each tenant\'s prices with that tenant\'s own key only', async () => {
    await t.stripeConfig.set('acme', { secretKey: 'sk_test_acme', webhookSecret: 'whsec_acme' })
    await t.stripeConfig.set('globex', { secretKey: 'sk_test_globex', webhookSecret: 'whsec_globex' })
    t.stripeState.priceListings.set('sk_test_acme', [listing({ id: 'price_acme', productName: 'Acme Pro' })])
    t.stripeState.priceListings.set('sk_test_globex', [listing({ id: 'price_globex', productName: 'Globex Pro' })])

    const acme = await t.app.inject({
      method: 'GET',
      url: '/tenants/acme/stripe-prices',
      headers: await t.headers({ tenant: 'acme', permissions: ['billing:manage'] }),
    })
    const globex = await t.app.inject({
      method: 'GET',
      url: '/tenants/globex/stripe-prices',
      headers: await t.headers({ tenant: 'globex', permissions: ['billing:manage'] }),
    })

    expect(acme.json().map((p: { id: string }) => p.id)).toEqual(['price_acme'])
    expect(globex.json().map((p: { id: string }) => p.id)).toEqual(['price_globex'])
  })
})
