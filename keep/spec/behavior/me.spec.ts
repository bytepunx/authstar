import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FastifyRequest } from 'fastify'
import buildTestApp, { type TestApp } from '../lib/test-app.js'
import { pickSubscription, refusalOf, RETRY_AFTER_SECONDS } from '../../src/routes/me.js'
import type { SubscriptionState } from '../../src/actors/subscription_actor.js'

// Behavior tier: design/stories/keep/006 ("GET /me/subscription") and ADR 0071.
// Tenant and account come from the forwarded internal JWT, never the URL.

async function seedSubscription(t: TestApp, id: string, overrides: Partial<SubscriptionState> = {}) {
  await t.consequent.handle(id, 'subscription.create', {
    stripeSubscriptionId: id,
    tenant: 'acme',
    scope: { account: 'acct_1' },
    stripePriceId: 'price_1',
    status: 'active',
    currentPeriodEnd: '2026-12-01T00:00:00.000Z',
    ...overrides,
  })
}

async function seedPlan(t: TestApp, id: string, stripePriceId: string, name: string, tenant = 'acme') {
  await t.consequent.handle(id, 'planMapping.create', {
    id, tenant, stripePriceId, name, seatLimit: null, grantedRoles: [], meter: null,
  })
}

describe('GET /me/subscription', () => {
  let t: TestApp

  beforeEach(async () => {
    t = await buildTestApp()
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await t.app.close()
  })

  it('returns status, plan name, and period end for the caller\'s own account-scoped subscription', async () => {
    await seedPlan(t, 'pm_1', 'price_1', 'Pro')
    await seedSubscription(t, 'sub_1')
    const headers = await t.headers({ accountId: 'acct_1' })

    const response = await t.app.inject({ method: 'GET', url: '/me/subscription', headers })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'active', planName: 'Pro', currentPeriodEnd: '2026-12-01T00:00:00.000Z' })
  })

  it('returns nulls, not 404, when the account has no subscription', async () => {
    const headers = await t.headers({ accountId: 'acct_1' })
    const response = await t.app.inject({ method: 'GET', url: '/me/subscription', headers })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: null, planName: null, currentPeriodEnd: null })
  })

  it('never shows another account\'s or another tenant\'s subscription', async () => {
    await seedSubscription(t, 'sub_other_account', { scope: { account: 'acct_2' } })
    await seedSubscription(t, 'sub_other_tenant', { tenant: 'other' })
    const headers = await t.headers({ accountId: 'acct_1' })
    const response = await t.app.inject({ method: 'GET', url: '/me/subscription', headers })
    expect(response.json().status).toBeNull()
  })

  it('gives a null plan name when the price has no plan mapping', async () => {
    await seedSubscription(t, 'sub_1', { stripePriceId: 'price_unmapped' })
    const headers = await t.headers({ accountId: 'acct_1' })
    const response = await t.app.inject({ method: 'GET', url: '/me/subscription', headers })
    expect(response.json()).toEqual({ status: 'active', planName: null, currentPeriodEnd: '2026-12-01T00:00:00.000Z' })
  })

  it('prefers a live subscription over a canceled one for the same account', async () => {
    await seedPlan(t, 'pm_old', 'price_old', 'Old')
    await seedPlan(t, 'pm_new', 'price_new', 'New')
    await seedSubscription(t, 'sub_new', { stripePriceId: 'price_new', status: 'past_due' })
    await seedSubscription(t, 'sub_old', { stripePriceId: 'price_old', status: 'canceled' })
    const headers = await t.headers({ accountId: 'acct_1' })
    const response = await t.app.inject({ method: 'GET', url: '/me/subscription', headers })
    expect(response.json()).toMatchObject({ status: 'past_due', planName: 'New' })
  })

  it('is 403 without a token and with a token that has no account', async () => {
    const none = await t.app.inject({ method: 'GET', url: '/me/subscription' })
    expect(none.statusCode).toBe(403)
    expect(none.json()).toEqual({ error: 'forbidden' })

    const noAccount = await t.app.inject({ method: 'GET', url: '/me/subscription', headers: await t.headers({}) })
    expect(noAccount.statusCode).toBe(403)
    expect(noAccount.json()).toEqual({ error: 'forbidden' })
  })

  // I-0038: while tower restarted, portcullis failed open and forwarded a
  // degraded token, which keep answered with the same 403 as "not you".
  it('is 503 with Retry-After for a degraded token, which says tower was unreachable, not who the caller is', async () => {
    await seedSubscription(t, 'sub_1')
    const headers = await t.headers({ enrichmentStatus: 'degraded' })
    const response = await t.app.inject({ method: 'GET', url: '/me/subscription', headers })
    expect(response.statusCode).toBe(503)
    expect(response.headers['retry-after']).toBe(String(RETRY_AFTER_SECONDS))
    expect(response.json()).toEqual({ error: 'unavailable' })
  })

  it('logs each refusal once, naming its case and the tenant only', async () => {
    const info = vi.spyOn(t.app.log, 'info')
    await t.app.inject({ method: 'GET', url: '/me/subscription' })
    await t.app.inject({ method: 'GET', url: '/me/subscription', headers: await t.headers({ enrichmentStatus: 'degraded' }) })
    await t.app.inject({ method: 'GET', url: '/me/subscription', headers: await t.headers({}) })

    // Fastify's own request logging goes through the same logger, so keep
    // only the events that carry a refusal case (field names, not text).
    const refusals = info.mock.calls
      .map((call) => call[0] as unknown)
      .filter((obj): obj is Record<string, unknown> => typeof obj === 'object' && obj !== null && 'case' in obj)
    expect(refusals).toEqual([
      { case: 'no_token', tenant: undefined },
      { case: 'degraded', tenant: 'acme' },
      { case: 'no_account', tenant: 'acme' },
    ])
  })
})

describe('refusalOf', () => {
  const ok = { enrichmentStatus: 'ok', accountId: 'acct_1', tenant: 'acme' } as NonNullable<FastifyRequest['authstar']>
  it('names each case, checking a degraded token before its missing account', () => {
    expect(refusalOf(undefined)).toBe('no_token')
    expect(refusalOf({ ...ok, enrichmentStatus: 'degraded', accountId: undefined })).toBe('degraded')
    expect(refusalOf({ ...ok, accountId: undefined })).toBe('no_account')
    expect(refusalOf(ok)).toBeUndefined()
  })
})

describe('pickSubscription', () => {
  const base = { tenant: 'acme', scope: { account: 'a' }, stripePriceId: 'p', currentPeriodEnd: '' } as const
  it('returns undefined for no subscriptions', () => {
    expect(pickSubscription([])).toBeUndefined()
  })
  it('returns the newest ended subscription when none is live', () => {
    const picked = pickSubscription([
      { ...base, stripeSubscriptionId: 'a', status: 'canceled', createdAt: '2026-01-01T00:00:00.000Z' },
      { ...base, stripeSubscriptionId: 'b', status: 'canceled', createdAt: '2026-02-01T00:00:00.000Z' },
    ])
    expect(picked?.stripeSubscriptionId).toBe('b')
  })
})
