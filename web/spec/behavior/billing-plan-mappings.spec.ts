import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { isHttpError, isRedirect } from '@sveltejs/kit'
import { load } from '../../src/routes/(admin)/billing/plan-mappings/+page.server'
import { actions as newActions, load as loadNew } from '../../src/routes/(admin)/billing/plan-mappings/new/+page.server'
import { actions as detailActions, load as loadDetail } from '../../src/routes/(admin)/billing/plan-mappings/[id]/+page.server'
import { createKeepClient } from '../../src/lib/server/clients/keep'
import { createFakeKeepClient, fakePlanMapping, fakeStripePrice } from '../fixtures/fake-keep-client'
import { fakeSession } from '../fixtures/fake-session'

function formRequest(fields: Record<string, string>): Request {
	const form = new FormData()
	for (const [key, value] of Object.entries(fields)) form.append(key, value)
	return new Request('http://web.internal/billing/plan-mappings', { method: 'POST', body: form })
}

describe('billing/plan-mappings list load', () => {
	it('returns the tenant\'s active plan mappings from keep', async () => {
		const keep = createFakeKeepClient({
			planMappings: [fakePlanMapping({ id: 'pm_1', name: 'Family' }), fakePlanMapping({ id: 'pm_2', name: 'Business' })],
		})
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await load({ locals: { session, clients: { keep } } } as Parameters<typeof load>[0])
		expect(result.planMappings.map((m) => m.id)).toEqual(['pm_1', 'pm_2'])
	})

	it('403s without billing:read/manage', async () => {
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

describe('billing/plan-mappings/[id] detail load', () => {
	it('returns the mapping by id', async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping({ id: 'pm_1', name: 'Family' })] })
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await loadDetail({
			locals: { session, clients: { keep } },
			params: { id: 'pm_1' },
		} as Parameters<typeof loadDetail>[0])
		expect(result.planMapping.name).toBe('Family')
	})

	it('404s for an unknown id', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })

		try {
			await loadDetail({
				locals: { session, clients: { keep } },
				params: { id: 'pm_missing' },
			} as Parameters<typeof loadDetail>[0])
			expect.unreachable('expected load to throw a 404')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(404)
		}
	})
})

describe('billing/plan-mappings/[id] update action', () => {
	it('updates name/seatLimit/grantedRoles/meter, never touching stripePriceId', async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping({ id: 'pm_1', stripePriceId: 'price_original' })] })
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await detailActions.update({
			request: formRequest({ name: 'Renamed', grantedRoles: 'loci:plan:business', seatLimit: '5', meter: 'seats' }),
			locals: { session, clients: { keep } },
			params: { id: 'pm_1' },
		} as Parameters<typeof detailActions.update>[0])

		expect(result).toEqual({ success: true })
		expect(keep.updatePlanMapping).toHaveBeenCalledWith('acme', 'pm_1', {
			name: 'Renamed',
			seatLimit: 5,
			grantedRoles: [{ application: 'loci', role: 'plan:business' }],
			meter: 'seats',
			apiKeyLimit: null,
			apiKeyRateLimit: null,
		})
	})

	it('rejects a submission missing name', async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping({ id: 'pm_1' })] })
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await detailActions.update({
			request: formRequest({ name: '' }),
			locals: { session, clients: { keep } },
			params: { id: 'pm_1' },
		} as Parameters<typeof detailActions.update>[0])

		expect(result?.status).toBe(400)
		expect(result?.data?.fieldErrors).toMatchObject({ name: expect.any(String) })
		expect(keep.updatePlanMapping).not.toHaveBeenCalled()
	})
})

describe('billing/plan-mappings/[id] retire action', () => {
	it('retires the mapping and redirects to the list', async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping({ id: 'pm_1' })] })
		const session = fakeSession({ permissions: ['billing:manage'] })

		try {
			await detailActions.retire({
				locals: { session, clients: { keep } },
				params: { id: 'pm_1' },
			} as Parameters<typeof detailActions.retire>[0])
			expect.unreachable('expected a redirect')
		} catch (err) {
			expect(isRedirect(err)).toBe(true)
		}

		expect(keep.retirePlanMapping).toHaveBeenCalledWith('acme', 'pm_1')
	})
})

describe('billing/plan-mappings/new create action', () => {
	it('parses "application:role" pairs and creates the mapping', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })

		try {
			await newActions.default({
				request: formRequest({
					stripePriceId: 'price_family',
					name: 'Family',
					grantedRoles: 'loci:plan-family, loci:plan-business',
				}),
				locals: { session, clients: { keep } },
			} as Parameters<typeof newActions.default>[0])
			expect.unreachable('expected a redirect')
		} catch (err) {
			expect(isRedirect(err)).toBe(true)
		}

		expect(keep.createPlanMapping).toHaveBeenCalledWith('acme', {
			stripePriceId: 'price_family',
			name: 'Family',
			seatLimit: null,
			grantedRoles: [
				{ application: 'loci', role: 'plan-family' },
				{ application: 'loci', role: 'plan-business' },
			],
			meter: null,
			apiKeyLimit: null,
			apiKeyRateLimit: null,
		})
	})

	it('splits only on the first colon -- a role name that itself contains one is preserved whole', async () => {
		// Regression test: role names are an open, app-owned vocabulary that
		// routinely contain colons (e.g. tower's real "plan:business"/
		// "plan:family" roles) -- naively splitting each "application:role"
		// entry on every colon silently truncated the role to just "plan".
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })

		try {
			await newActions.default({
				request: formRequest({
					stripePriceId: 'price_business',
					name: 'Business',
					grantedRoles: 'loci:plan:business',
				}),
				locals: { session, clients: { keep } },
			} as Parameters<typeof newActions.default>[0])
			expect.unreachable('expected a redirect')
		} catch (err) {
			expect(isRedirect(err)).toBe(true)
		}

		expect(keep.createPlanMapping).toHaveBeenCalledWith('acme', {
			stripePriceId: 'price_business',
			name: 'Business',
			seatLimit: null,
			grantedRoles: [{ application: 'loci', role: 'plan:business' }],
			meter: null,
			apiKeyLimit: null,
			apiKeyRateLimit: null,
		})
	})

	it('rejects a malformed granted-role entry without calling keep', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await newActions.default({
			request: formRequest({ stripePriceId: 'price_1', name: 'Plan', grantedRoles: 'not-a-pair' }),
			locals: { session, clients: { keep } },
		} as Parameters<typeof newActions.default>[0])

		expect(result?.status).toBe(400)
		expect(result?.data?.fieldErrors?.grantedRoles).toContain('not-a-pair')
		expect(keep.createPlanMapping).not.toHaveBeenCalled()
	})

	it('rejects a submission missing required fields', async () => {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await newActions.default({
			request: formRequest({ stripePriceId: '', name: '' }),
			locals: { session, clients: { keep } },
		} as Parameters<typeof newActions.default>[0])

		expect(result?.status).toBe(400)
		expect(result?.data?.fieldErrors).toMatchObject({ stripePriceId: expect.any(String), name: expect.any(String) })
	})
})

describe('billing/plan-mappings when keep fails -- S-0011', () => {
	let log: MockInstance<typeof console.log>
	beforeEach(() => {
		log = vi.spyOn(console, 'log').mockImplementation(() => {})
	})
	afterEach(() => {
		log.mockRestore()
	})

	it('turns a keep 500 on the list load into a 502', async () => {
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

	it('turns a keep 500 on the detail load into a 502', async () => {
		const keep = createFakeKeepClient({ failWithStatus: 500 })
		const session = fakeSession({ permissions: ['billing:manage'] })
		try {
			await loadDetail({ locals: { session, clients: { keep } }, params: { id: 'pm_1' } } as Parameters<typeof loadDetail>[0])
			expect.unreachable('expected a 502')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(502)
		}
	})

	it('returns fail(502) from retire rather than redirecting', async () => {
		const keep = createFakeKeepClient({ failWithStatus: 500 })
		const session = fakeSession({ permissions: ['billing:manage'] })
		const result = await detailActions.retire({
			locals: { session, clients: { keep } },
			params: { id: 'pm_1' },
		} as Parameters<typeof detailActions.retire>[0])
		expect(result?.status).toBe(502)
		expect(result?.data?.formError).toContain('keep')
	})

	it('still returns fail(502) from the create action', async () => {
		const keep = createFakeKeepClient({ failWithStatus: 500 })
		const session = fakeSession({ permissions: ['billing:manage'] })
		const result = await newActions.default({
			request: formRequest({ stripePriceId: 'price_basic', name: 'Basic' }),
			locals: { session, clients: { keep } },
		} as Parameters<typeof newActions.default>[0])
		expect(result?.status).toBe(502)
	})
})

describe('billing/plan-mappings/new load', () => {
	it('lists the tenant\'s active Stripe prices from keep', async () => {
		const keep = createFakeKeepClient({
			stripePrices: [fakeStripePrice({ id: 'price_pro' }), fakeStripePrice({ id: 'price_once', productName: 'Setup', interval: null })],
		})
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await loadNew({ locals: { session, clients: { keep } } } as Parameters<typeof loadNew>[0])
		expect(result.prices.map((p) => p.id)).toEqual(['price_pro', 'price_once'])
		expect(result.pricesNotice).toBeNull()
		expect(keep.listStripePrices).toHaveBeenCalledWith('acme')
	})

	it('survives a tenant with no Stripe configuration (409) with a notice and no prices', async () => {
		const keep = createFakeKeepClient({ stripePricesStatus: 409 })
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await loadNew({ locals: { session, clients: { keep } } } as Parameters<typeof loadNew>[0])
		expect(result.prices).toEqual([])
		expect(result.pricesNotice).toContain('no Stripe configuration')
	})

	it('survives Stripe failing (502) with a notice that pasting still works', async () => {
		const keep = createFakeKeepClient({ stripePricesStatus: 502 })
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await loadNew({ locals: { session, clients: { keep } } } as Parameters<typeof loadNew>[0])
		expect(result.prices).toEqual([])
		expect(result.pricesNotice).toContain('paste a price ID')
	})
})

describe('billing/plan-mappings/new create action, choosing a listed price', () => {
	async function submit(fields: Record<string, string>) {
		const keep = createFakeKeepClient()
		const session = fakeSession({ permissions: ['billing:manage'] })
		const result = await newActions
			.default({
				request: formRequest(fields),
				locals: { session, clients: { keep } },
			} as Parameters<typeof newActions.default>[0])
			.catch((err: unknown) => {
				if (isRedirect(err)) return 'redirected'
				throw err
			})
		return { keep, result }
	}

	it('submits the chosen price\'s ID', async () => {
		const { keep, result } = await submit({ stripePriceChoice: 'price_pro', stripePriceId: '', name: 'Pro' })

		expect(result).toBe('redirected')
		expect(keep.createPlanMapping).toHaveBeenCalledWith('acme', expect.objectContaining({ stripePriceId: 'price_pro' }))
	})

	it('submits a pasted ID, which wins over a chosen price', async () => {
		const { keep, result } = await submit({ stripePriceChoice: 'price_pro', stripePriceId: 'price_archived', name: 'Legacy' })

		expect(result).toBe('redirected')
		expect(keep.createPlanMapping).toHaveBeenCalledWith('acme', expect.objectContaining({ stripePriceId: 'price_archived' }))
	})

	it('requires a chosen or pasted price', async () => {
		const { keep, result } = await submit({ stripePriceChoice: '', stripePriceId: '', name: 'Pro' })

		expect(result).not.toBe('redirected')
		if (result === 'redirected' || !result) return expect.unreachable('expected a 400')
		expect(result.status).toBe(400)
		expect(result.data?.fieldErrors).toMatchObject({ stripePriceId: expect.any(String) })
		expect(keep.createPlanMapping).not.toHaveBeenCalled()
	})
})

// ADR-0108: keep with S-0005 returns a plan's roles as `roles`; keep before
// it returns `grantedRoles`. Web's keep client reads either as `roles`.
describe('keep client plan-mapping roles (ADR-0108)', () => {
	const base = {
		id: 'pm_1',
		tenant: 'acme',
		stripePriceId: 'price_1',
		name: 'Pro',
		seatLimit: null,
		meter: null,
		apiKeyLimit: null,
		apiKeyRateLimit: null,
		unitAmount: 1200,
		currency: 'usd',
		interval: 'month',
		status: 'active',
	}
	const loci = [{ application: 'loci', role: 'plan:business' }]

	function clientReturning(body: unknown) {
		const fetch = async () => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })
		return createKeepClient({ baseUrl: 'http://keep.internal', authorization: 'token', fetch })
	}

	it('reads roles from a keep that returns roles', async () => {
		const mapping = await clientReturning({ ...base, roles: loci }).getPlanMapping('acme', 'pm_1')
		expect(mapping?.roles).toEqual(loci)
		expect(mapping).not.toHaveProperty('grantedRoles')
	})

	it('reads roles from a keep that still returns grantedRoles', async () => {
		const [mapping] = await clientReturning([{ ...base, grantedRoles: loci }]).listPlanMappings('acme')
		expect(mapping.roles).toEqual(loci)
		expect(mapping).not.toHaveProperty('grantedRoles')
	})

	it('reads roles from create and update responses too', async () => {
		const created = await clientReturning({ ...base, grantedRoles: loci }).createPlanMapping('acme', { stripePriceId: 'price_1', name: 'Pro', grantedRoles: loci })
		const updated = await clientReturning({ ...base, roles: loci }).updatePlanMapping('acme', 'pm_1', { name: 'Pro' })
		expect(created.roles).toEqual(loci)
		expect(updated.roles).toEqual(loci)
	})

	it('the list load exposes each mapping\'s roles', async () => {
		const keep = createFakeKeepClient({ planMappings: [fakePlanMapping({ id: 'pm_1', roles: loci })] })
		const session = fakeSession({ permissions: ['billing:manage'] })

		const result = await load({ locals: { session, clients: { keep } } } as Parameters<typeof load>[0])
		expect(result.planMappings[0].roles).toEqual(loci)
	})
})
