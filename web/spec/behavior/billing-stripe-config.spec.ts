import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { isHttpError } from '@sveltejs/kit'
import { actions, load } from '../../src/routes/(admin)/billing/stripe-config/+page.server'
import { createFakeKeepClient } from '../fixtures/fake-keep-client'
import { fakeSession } from '../fixtures/fake-session'

// Behavior tier: the "empty admin dashboard" gap this whole page closes --
// there was previously no path from a logged-in tenant admin's session to
// keep's stripe-config route at all (keep has no operator-token bypass,
// unlike tower). Exercised the same way applications-create.spec.ts does:
// calling the generated `load`/`actions` directly.

function formRequest(fields: Record<string, string>): Request {
	const form = new FormData()
	for (const [key, value] of Object.entries(fields)) form.append(key, value)
	return new Request('http://web.internal/billing/stripe-config', { method: 'POST', body: form })
}

describe('billing/stripe-config load', () => {
	it('reports configured: false when keep has no stripe-config for this tenant yet', async () => {
		const keep = createFakeKeepClient({ stripeConfigured: false })
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await load({ locals: { session, clients: { keep } } } as Parameters<typeof load>[0])
		expect(result.configured).toBe(false)
	})

	it('reports configured: true once keep has one', async () => {
		const keep = createFakeKeepClient({ stripeConfigured: true })
		const session = fakeSession({ permissions: ['billing:read'] })

		const result = await load({ locals: { session, clients: { keep } } } as Parameters<typeof load>[0])
		expect(result.configured).toBe(true)
	})

	it('403s an account without billing:read/manage', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['applications:manage'] })

		try {
			await load({ locals: { session, clients: { keep } } } as Parameters<typeof load>[0])
			expect.unreachable('expected load to throw a 403')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(403)
		}
	})
})

describe('billing/stripe-config set action', () => {
	it('rejects a submission missing either field', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await actions.default({
			request: formRequest({ secretKey: '' }),
			locals: { session, clients: { keep } },
		} as Parameters<typeof actions.default>[0])

		expect(result?.status).toBe(400)
		expect(result?.data?.fieldErrors).toMatchObject({ secretKey: expect.any(String), webhookSecret: expect.any(String) })
		expect(keep.setStripeConfig).not.toHaveBeenCalled()
	})

	it('sets the config and never echoes the secret values back', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await actions.default({
			request: formRequest({ secretKey: 'sk_live_abc', webhookSecret: 'whsec_abc' }),
			locals: { session, clients: { keep } },
		} as Parameters<typeof actions.default>[0])

		expect(result).toEqual({ success: true })
		expect(JSON.stringify(result)).not.toContain('sk_live_abc')
		expect(keep.setStripeConfig).toHaveBeenCalledWith('acme', { secretKey: 'sk_live_abc', webhookSecret: 'whsec_abc' })
	})
})

describe('billing/stripe-config when keep fails -- S-0011', () => {
	let log: MockInstance<typeof console.log>
	beforeEach(() => {
		log = vi.spyOn(console, 'log').mockImplementation(() => {})
	})
	afterEach(() => {
		log.mockRestore()
	})

	it('turns a keep 500 on the load into a 502, not SvelteKit\'s default 500', async () => {
		const keep = createFakeKeepClient({ failWithStatus: 500 })
		const session = fakeSession({ permissions: ['billing:manage'] })
		try {
			await load({ locals: { session, clients: { keep } } } as Parameters<typeof load>[0])
			expect.unreachable('expected a 502')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(502)
		}
	})

	it('still returns fail(502) from the set action', async () => {
		const keep = createFakeKeepClient({ failWithStatus: 500 })
		const session = fakeSession({ permissions: ['billing:manage'] })
		const result = await actions.default({
			request: formRequest({ secretKey: 'sk_test_abc', webhookSecret: 'whsec_abc' }),
			locals: { session, clients: { keep } },
		} as Parameters<typeof actions.default>[0])
		expect(result?.status).toBe(502)
	})
})

// I-0085: keep answers 400 only when Stripe refused the key, and 502 when it
// could not check the key with Stripe. The form says which.
describe('billing/stripe-config set action form errors -- I-0085', () => {
	let log: MockInstance<typeof console.log>
	beforeEach(() => {
		log = vi.spyOn(console, 'log').mockImplementation(() => {})
	})
	afterEach(() => {
		log.mockRestore()
	})

	async function submitWithKeepStatus(status: number) {
		const keep = createFakeKeepClient({ failWithStatus: status })
		const session = fakeSession({ permissions: ['billing:manage'] })
		return actions.default({
			request: formRequest({ secretKey: 'sk_test_abc', webhookSecret: 'whsec_abc' }),
			locals: { session, clients: { keep } },
		} as Parameters<typeof actions.default>[0])
	}

	it('says keep rejected the key when keep answers 400', async () => {
		const result = await submitWithKeepStatus(400)
		expect(result?.status).toBe(400)
		expect(result?.data?.formError).toBe(
			'keep rejected this key -- check it against the tenant\'s actual Stripe account and try again',
		)
	})

	it('says keep could not check the key with Stripe when keep answers 502, not that it rejected it', async () => {
		const result = await submitWithKeepStatus(502)
		expect(result?.status).toBe(502)
		expect(result?.data?.formError).toBe(
			'keep could not reach Stripe to check this key -- nothing was saved, try again in a moment',
		)
		expect(result?.data?.formError).not.toContain('rejected')
	})
})
