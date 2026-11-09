import { describe, expect, it } from 'vitest'
import { isActionFailure, isHttpError, isRedirect } from '@sveltejs/kit'
import { actions, load } from '../../src/routes/(hosted)/_authstar/upgrade/+page.server'
import type { CheckoutSessionErrorReason } from '../../src/lib/server/clients/keep'
import { FAKE_CHECKOUT_URL, createFakeKeepClient, fakePlanMapping } from '../fixtures/fake-keep-client'
import { fakeSession } from '../fixtures/fake-session'

// ADR-0065: a plain account of the tenant, with no admin permissions at all.
const account = () => fakeSession({ accountId: 'account_42', permissions: [], roles: [] })

function choose(planMappingId: string, headers: Record<string, string> = {}, extra: Record<string, string> = {}): Request {
	const form = new FormData()
	form.append('planMappingId', planMappingId)
	for (const [key, value] of Object.entries(extra)) form.append(key, value)
	return new Request('http://web.internal:3000/_authstar/upgrade', { method: 'POST', body: form, headers })
}

type LoadEvent = Parameters<typeof load>[0]
type ActionEvent = Parameters<typeof actions.default>[0]

async function runAction(event: Partial<ActionEvent>): Promise<unknown> {
	try {
		return await actions.default(event as ActionEvent)
	} catch (err) {
		return err
	}
}

describe('/_authstar/upgrade load', () => {
	it("lists the tenant's active plan mappings with their price details", async () => {
		const keep = createFakeKeepClient({
			planMappings: [
				fakePlanMapping({ id: 'pm_basic', name: 'Basic', unitAmount: 1000, currency: 'usd', interval: 'month' }),
				fakePlanMapping({ id: 'pm_pro', name: 'Pro', unitAmount: 12000, currency: 'eur', interval: 'year' }),
				fakePlanMapping({ id: 'pm_yen', name: 'Yen', unitAmount: 500, currency: 'jpy', interval: 'month' }),
				fakePlanMapping({ id: 'pm_old', name: 'Old', status: 'retired' }),
			],
		})

		const result = await load({ locals: { session: account(), clients: { keep } } } as unknown as LoadEvent)

		expect(keep.listPlanMappings).toHaveBeenCalledWith('acme', 'active')
		expect(result).toEqual({
			notice: null,
			plans: [
				{ id: 'pm_basic', name: 'Basic', price: '$10.00', interval: 'month' },
				{ id: 'pm_pro', name: 'Pro', price: '€120.00', interval: 'year' },
				{ id: 'pm_yen', name: 'Yen', price: '¥500', interval: 'month' },
			],
		})
	})

	it('shows no price when keep has no amount cached', async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping({ id: 'pm_1', unitAmount: null })] })

		const result = await load({ locals: { session: account(), clients: { keep } } } as unknown as LoadEvent)

		expect(result?.plans[0].price).toBeNull()
	})

	it('answers an empty list when the tenant offers no plans', async () => {
		const keep = createFakeKeepClient()

		const result = await load({ locals: { session: account(), clients: { keep } } } as unknown as LoadEvent)

		expect(result).toEqual({ plans: [], notice: null })
	})

	it('answers 401 without a session (portcullis sends the browser to sign in first)', async () => {
		const keep = createFakeKeepClient()

		try {
			await load({ locals: { session: null, clients: { keep } } } as unknown as LoadEvent)
			expect.unreachable('expected a 401')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(401)
		}
		expect(keep.listPlanMappings).not.toHaveBeenCalled()
	})

	it('shows a plain notice, not an error, for a session without an account (degraded)', async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping()] })
		const session = fakeSession({ accountId: '', enrichmentStatus: 'degraded', permissions: [], roles: [] })

		const result = await load({ locals: { session, clients: { keep } } } as unknown as LoadEvent)

		expect(result?.plans).toEqual([])
		expect(result?.notice).toMatch(/could not be confirmed/)
		expect(keep.listPlanMappings).not.toHaveBeenCalled()
	})

	it('maps keep failing to a handled 502', async () => {
		const keep = createFakeKeepClient({ failWithStatus: 503 })

		try {
			await load({ locals: { session: account(), clients: { keep } } } as unknown as LoadEvent)
			expect.unreachable('expected a 502')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(502)
		}
	})
})

describe('/_authstar/upgrade action', () => {
	it("answers a 303 to Stripe's URL, for the caller's account, with both return URLs on the forwarded host", async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping({ id: 'pm_basic' })] })

		const result = await runAction({
			request: choose('pm_basic', { 'x-forwarded-host': 'math.acme.example.com', 'x-forwarded-proto': 'https' }),
			url: new URL('http://web.internal:3000/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(isRedirect(result)).toBe(true)
		if (isRedirect(result)) {
			expect(result.status).toBe(303)
			expect(result.location).toBe(FAKE_CHECKOUT_URL)
		}
		expect(keep.createCheckoutSession).toHaveBeenCalledWith('acme', {
			planMappingId: 'pm_basic',
			scope: { account: 'account_42' },
			successUrl: 'https://math.acme.example.com/_authstar/upgrade/success',
			cancelUrl: 'https://math.acme.example.com/_authstar/upgrade/cancelled',
		})
	})

	it("refuses to redirect anywhere but Stripe's Checkout origin", async () => {
		const keep = createFakeKeepClient({ checkoutUrl: 'https://evil.example/pay' })

		const result = await runAction({
			request: choose('pm_1'),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(isRedirect(result)).toBe(false)
		expect(result).toBeInstanceOf(Error)
	})

	it('defaults the forwarded scheme to https, and takes http only when the edge says so', async () => {
		const keep = createFakeKeepClient()

		await runAction({
			request: choose('pm_1', { 'x-forwarded-host': 'app.acme.test:8443' }),
			url: new URL('http://web.internal:3000/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})
		await runAction({
			request: choose('pm_1', { 'x-forwarded-host': 'app.acme.test', 'x-forwarded-proto': 'http' }),
			url: new URL('http://web.internal:3000/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		const calls = (keep.createCheckoutSession as unknown as { mock: { calls: Array<[string, { successUrl: string }]> } }).mock.calls
		expect(calls[0][1].successUrl).toBe('https://app.acme.test:8443/_authstar/upgrade/success')
		expect(calls[1][1].successUrl).toBe('http://app.acme.test/_authstar/upgrade/success')
	})

	it("falls back to the request's own origin without a forwarded host, or with a malformed one", async () => {
		const keep = createFakeKeepClient()

		await runAction({
			request: choose('pm_1'),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})
		await runAction({
			request: choose('pm_1', { 'x-forwarded-host': 'evil.example/path?x=' }),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		const calls = (keep.createCheckoutSession as unknown as { mock: { calls: Array<[string, { successUrl: string; cancelUrl: string }]> } }).mock.calls
		expect(calls[0][1].cancelUrl).toBe('http://localhost:4173/_authstar/upgrade/cancelled')
		expect(calls[1][1].successUrl).toBe('http://localhost:4173/_authstar/upgrade/success')
	})

	it('never takes the return URLs from the form', async () => {
		const keep = createFakeKeepClient()

		await runAction({
			request: choose('pm_1', {}, { successUrl: 'https://evil.example/ok', cancelUrl: 'https://evil.example/no' }),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(keep.createCheckoutSession).toHaveBeenCalledWith('acme', expect.objectContaining({
			successUrl: 'http://localhost:4173/_authstar/upgrade/success',
			cancelUrl: 'http://localhost:4173/_authstar/upgrade/cancelled',
		}))
	})

	it.each<[CheckoutSessionErrorReason, number, RegExp]>([
		['plan-mapping-not-found', 404, /not available/],
		['plan-mapping-retired', 409, /no longer offered/],
		['stripe-not-configured', 409, /Payments are not set up/],
		['forbidden', 403, /not allowed/],
	])('renders a plain message when keep refuses with %s', async (reason, status, message) => {
		const keep = createFakeKeepClient({ checkoutError: reason })

		const result = await runAction({
			request: choose('pm_1'),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(isActionFailure(result)).toBe(true)
		if (isActionFailure(result)) {
			expect(result.status).toBe(status)
			expect((result.data as { formError: string }).formError).toMatch(message)
		}
	})

	it('renders a plain message when keep fails outright', async () => {
		const keep = createFakeKeepClient({ failWithStatus: 500 })

		const result = await runAction({
			request: choose('pm_1'),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(isActionFailure(result)).toBe(true)
		if (isActionFailure(result)) expect(result.status).toBe(502)
	})

	it('asks for a plan when none was chosen', async () => {
		const keep = createFakeKeepClient()

		const result = await runAction({
			request: choose(''),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(isActionFailure(result)).toBe(true)
		if (isActionFailure(result)) expect(result.status).toBe(400)
		expect(keep.createCheckoutSession).not.toHaveBeenCalled()
	})

	it('refuses a session without an account with a plain message', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ accountId: '', enrichmentStatus: 'degraded', permissions: [], roles: [] })

		const result = await runAction({
			request: choose('pm_1'),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session, clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(isActionFailure(result)).toBe(true)
		if (isActionFailure(result)) expect(result.status).toBe(403)
		expect(keep.createCheckoutSession).not.toHaveBeenCalled()
	})

	it('answers 401 without a session', async () => {
		const keep = createFakeKeepClient()

		const result = await runAction({
			request: choose('pm_1'),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: null, clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(isHttpError(result)).toBe(true)
		if (isHttpError(result)) expect(result.status).toBe(401)
		expect(keep.createCheckoutSession).not.toHaveBeenCalled()
	})

	it('passes any other error through unhandled', async () => {
		const keep = createFakeKeepClient()
		;(keep.createCheckoutSession as unknown as { mockRejectedValue: (e: unknown) => void }).mockRejectedValue(new TypeError('boom'))

		const result = await runAction({
			request: choose('pm_1'),
			url: new URL('http://localhost:4173/_authstar/upgrade'),
			locals: { session: account(), clients: { keep } } as unknown as ActionEvent['locals'],
		})

		expect(result).toBeInstanceOf(TypeError)
	})
})
