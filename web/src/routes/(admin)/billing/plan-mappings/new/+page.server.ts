import { fail, redirect } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { requireSection } from '$lib/server/guard'
import { KeepRequestError, type StripePriceListing } from '$lib/server/clients/keep'
import { parseGrantedRoles } from '$lib/server/plan-mapping-form'

// ADR-0110: the form offers the tenant's live Stripe prices. A failure to
// list them never breaks the page -- a pasted price ID still works.
export const load: PageServerLoad = async ({ locals }) => {
	const session = requireSection(locals.session, 'billing')
	let prices: StripePriceListing[] = []
	let pricesNotice: string | null = null
	try {
		prices = await locals.clients.keep.listStripePrices(session.tenantSlug)
	} catch (err) {
		if (!(err instanceof KeepRequestError)) throw err
		pricesNotice =
			err.status === 409
				? 'This tenant has no Stripe configuration yet -- set it under Billing > Stripe configuration to choose from your prices. You can still paste a price ID below.'
				: 'Your Stripe prices could not be loaded right now. You can still paste a price ID below.'
	}
	return { prices, pricesNotice }
}

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const session = requireSection(locals.session, 'billing')
		const form = await request.formData()

		// A pasted ID wins over the list's choice: it is the way to name a
		// price the list does not show.
		const pastedPriceId = String(form.get('stripePriceId') ?? '').trim()
		const chosenPriceId = String(form.get('stripePriceChoice') ?? '').trim()
		const stripePriceId = pastedPriceId || chosenPriceId
		const name = String(form.get('name') ?? '').trim()
		const seatLimitRaw = String(form.get('seatLimit') ?? '').trim()
		const apiKeyLimitRaw = String(form.get('apiKeyLimit') ?? '').trim()
		const apiKeyRateLimitRaw = String(form.get('apiKeyRateLimitRequestsPerMinute') ?? '').trim()
		const apiKeyRateLimitBurstRaw = String(form.get('apiKeyRateLimitBurst') ?? '').trim()
		const { roles: grantedRoles, invalid: invalidRoles } = parseGrantedRoles(form.get('grantedRoles'))

		const fieldErrors: Record<string, string> = {}
		if (!stripePriceId) fieldErrors.stripePriceId = 'choose a Stripe price or paste its ID'
		if (!name) fieldErrors.name = 'name is required'
		if (invalidRoles.length > 0) {
			fieldErrors.grantedRoles = `each entry must be "application:role" -- invalid: ${invalidRoles.join(', ')}`
		}
		if (apiKeyRateLimitBurstRaw && !apiKeyRateLimitRaw) {
			fieldErrors.apiKeyRateLimitBurst = 'burst only applies alongside a requests-per-minute rate limit'
		}
		if (Object.keys(fieldErrors).length > 0) {
			return fail(400, { fieldErrors, values: Object.fromEntries(form) })
		}

		try {
			const created = await locals.clients.keep.createPlanMapping(session.tenantSlug, {
				stripePriceId,
				name,
				seatLimit: seatLimitRaw ? Number(seatLimitRaw) : null,
				grantedRoles,
				meter: String(form.get('meter') ?? '').trim() || null,
				apiKeyLimit: apiKeyLimitRaw ? Number(apiKeyLimitRaw) : null,
				apiKeyRateLimit: apiKeyRateLimitRaw
					? {
							requestsPerMinute: Number(apiKeyRateLimitRaw),
							...(apiKeyRateLimitBurstRaw ? { burst: Number(apiKeyRateLimitBurstRaw) } : {}),
						}
					: null,
			})
			redirect(303, `/billing/plan-mappings#${created.id}`)
		} catch (err) {
			if (err instanceof KeepRequestError) {
				return fail(err.status >= 500 ? 502 : 400, {
					formError:
						'keep rejected this plan mapping -- check the Stripe price ID resolves against this tenant\'s account and every granted role references an existing, active application/role',
					values: Object.fromEntries(form),
				})
			}
			throw err
		}
	},
}
