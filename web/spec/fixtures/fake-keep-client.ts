import { vi, type Mock } from 'vitest'
import {
	CheckoutSessionError,
	KeepNotFoundError,
	KeepRequestError,
	type CheckoutSessionErrorReason,
	type CheckoutSessionInput,
	type KeepClient,
	type PlanMapping,
	type PlanMappingInput,
	type PlanMappingUpdate,
	type RevenueSummary,
	type StripeConfigInput,
	type StripePriceListing,
} from '../../src/lib/server/clients/keep'

// Mirrors fake-tower-client.ts's own conventions exactly -- an in-memory
// object satisfying `KeepClient` directly, no HTTP at all (per TESTING.md,
// this is what "backend calls faked" means for the behavior tier).

export interface FakeKeepClientOptions {
	stripeConfigured?: boolean
	planMappings?: PlanMapping[]
	/** Force every mutating call to fail as keep would reject it (409). */
	rejectMutations?: boolean
	/** Force every call to fail with this status, as keep does when it is down (500). */
	failWithStatus?: number
	/** The tenant's active Stripe prices, as keep's stripe-prices route lists them. */
	stripePrices?: StripePriceListing[]
	/** Make listStripePrices fail as keep would, with this status (409 no config, 502 Stripe failed). */
	stripePricesStatus?: number
	/** What `getRevenueSummary` answers; `fakeRevenueSummary()` by default. */
	revenueSummary?: RevenueSummary
	/** Make `getRevenueSummary` alone throw this. */
	revenueSummaryError?: Error
	/** The Stripe Checkout URL createCheckoutSession answers; defaults to FAKE_CHECKOUT_URL. */
	checkoutUrl?: string
	/** Make createCheckoutSession refuse as keep would, for this reason. */
	checkoutError?: CheckoutSessionErrorReason
}

export const FAKE_CHECKOUT_URL = 'https://checkout.stripe.com/c/pay/cs_test_fake'

export function createFakeKeepClient(options: FakeKeepClientOptions = {}) {
	let configured = options.stripeConfigured ?? false
	const mappings = new Map<string, PlanMapping>()
	for (const m of options.planMappings ?? []) mappings.set(m.id, m)
	let nextId = mappings.size + 1
	let nextSession = 0

	const client: KeepClient = {
		getStripeConfig: vi.fn(async () => (configured ? { configured: true } : null)),
		setStripeConfig: vi.fn(async (_tenantSlug: string, _input: StripeConfigInput) => {
			if (options.rejectMutations) throw new KeepRequestError('rejected', 400)
			configured = true
			return { configured: true }
		}),
		listStripePrices: vi.fn(async (_tenantSlug: string) => {
			if (options.stripePricesStatus) {
				throw new KeepRequestError(`keep: stripe-prices -> ${options.stripePricesStatus}`, options.stripePricesStatus)
			}
			return options.stripePrices ?? []
		}),
		listPlanMappings: vi.fn(async (_tenantSlug: string, status?: 'active' | 'retired' | 'all') => {
			const all = [...mappings.values()]
			const filterStatus = status ?? 'active'
			return filterStatus === 'all' ? all : all.filter((m) => m.status === filterStatus)
		}),
		createPlanMapping: vi.fn(async (tenantSlug: string, input: PlanMappingInput) => {
			if (options.rejectMutations) throw new KeepRequestError('rejected', 409)
			const created: PlanMapping = {
				id: `pm_${nextId++}`,
				tenant: tenantSlug,
				stripePriceId: input.stripePriceId,
				name: input.name,
				seatLimit: input.seatLimit ?? null,
				roles: input.grantedRoles ?? [],
				meter: input.meter ?? null,
				apiKeyLimit: input.apiKeyLimit ?? null,
				apiKeyRateLimit: input.apiKeyRateLimit ?? null,
				unitAmount: 1000,
				currency: 'usd',
				interval: 'month',
				status: 'active',
			}
			mappings.set(created.id, created)
			return created
		}),
		getPlanMapping: vi.fn(async (_tenantSlug: string, id: string) => mappings.get(id) ?? null),
		updatePlanMapping: vi.fn(async (_tenantSlug: string, id: string, input: PlanMappingUpdate) => {
			if (options.rejectMutations) throw new KeepRequestError('rejected', 409)
			const existing = mappings.get(id)
			if (!existing) throw new KeepNotFoundError(`no such plan mapping: ${id}`)
			const updated: PlanMapping = {
				...existing,
				...(input.name !== undefined ? { name: input.name } : {}),
				...(input.seatLimit !== undefined ? { seatLimit: input.seatLimit } : {}),
				...(input.grantedRoles !== undefined ? { roles: input.grantedRoles } : {}),
				...(input.meter !== undefined ? { meter: input.meter } : {}),
				...(input.apiKeyLimit !== undefined ? { apiKeyLimit: input.apiKeyLimit } : {}),
				...(input.apiKeyRateLimit !== undefined ? { apiKeyRateLimit: input.apiKeyRateLimit } : {}),
			}
			mappings.set(id, updated)
			return updated
		}),
		retirePlanMapping: vi.fn(async (_tenantSlug: string, id: string) => {
			const existing = mappings.get(id)
			if (!existing) throw new KeepNotFoundError(`no such plan mapping: ${id}`)
			const updated: PlanMapping = { ...existing, status: 'retired' }
			mappings.set(id, updated)
			return updated
		}),
		getRevenueSummary: vi.fn(async (_tenantSlug: string) => {
			if (options.revenueSummaryError) throw options.revenueSummaryError
			return options.revenueSummary ?? fakeRevenueSummary()
		}),
		createCheckoutSession: vi.fn(async (_tenantSlug: string, _input: CheckoutSessionInput) => {
			if (options.checkoutError) {
				throw new CheckoutSessionError(`keep: fake checkout refused (${options.checkoutError})`, options.checkoutError)
			}
			nextSession++
			return { id: `cs_test_${nextSession}`, url: options.checkoutUrl ?? FAKE_CHECKOUT_URL }
		}),
	}

	if (options.failWithStatus !== undefined) {
		const status = options.failWithStatus
		for (const method of Object.values(client)) {
			(method as unknown as Mock).mockRejectedValue(new KeepRequestError(`keep: fake -> ${status}`, status))
		}
	}

	return client
}

export function fakePlanMapping(overrides: Partial<PlanMapping> = {}): PlanMapping {
	return {
		id: 'pm_1',
		tenant: 'acme',
		stripePriceId: 'price_basic',
		name: 'Basic',
		seatLimit: null,
		roles: [{ application: 'demo-app', role: 'member' }],
		meter: null,
		apiKeyLimit: null,
		apiKeyRateLimit: null,
		unitAmount: 1000,
		currency: 'usd',
		interval: 'month',
		status: 'active',
		...overrides,
	}
}

export function fakeStripePrice(overrides: Partial<StripePriceListing> = {}): StripePriceListing {
	return {
		id: 'price_pro',
		productName: 'Pro',
		unitAmount: 1200,
		currency: 'usd',
		interval: 'month',
		...overrides,
	}
}

export function fakeRevenueSummary(overrides: Partial<RevenueSummary> = {}): RevenueSummary {
	return {
		mrr: 12500,
		activeCount: 3,
		byStatus: { active: 3, trialing: 1, past_due: 1 },
		byPlan: { Basic: 2, Growth: 3 },
		...overrides,
	}
}
