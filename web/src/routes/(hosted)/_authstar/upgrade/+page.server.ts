import { fail, redirect } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { requireSession } from '$lib/server/guard'
import { CheckoutSessionError, type CheckoutSessionErrorReason, type PlanMapping } from '$lib/server/clients/keep'
import { failUpstream, throwUpstreamError } from '$lib/server/upstream-error'

// ADR-0065: the hosted upgrade page. Portcullis proxies `/_authstar/upgrade`
// to web on the host the user came from, behind its auth gate (ADR-0066), so
// a request here carries the caller's internal JWT. The page lists the
// tenant's active plan mappings (ADR-0112 lets any signed-in caller of the
// tenant read them) and sends the chosen one to a Stripe Checkout session
// keep creates, for the caller's own account.

/** One plan as the page shows it. */
export interface UpgradePlan {
	id: string
	name: string
	/** The price, formatted for its currency, or null when keep has no amount cached. */
	price: string | null
	interval: 'month' | 'year'
}

/** The paths Stripe returns the user to, on the host they came from. */
const SUCCESS_PATH = '/_authstar/upgrade/success'
const CANCELLED_PATH = '/_authstar/upgrade/cancelled'

/** Stripe's hosted Checkout, the only external origin this page redirects to (ADR-0065). */
const STRIPE_CHECKOUT_ORIGIN = 'https://checkout.stripe.com'

const NO_ACCOUNT_MESSAGE =
	'Your account could not be confirmed, so no plan can be bought right now. Sign in again and retry.'

const CHECKOUT_FAILURES: Record<CheckoutSessionErrorReason, { status: number; message: string }> = {
	'plan-mapping-not-found': { status: 404, message: 'That plan is not available. Choose another plan.' },
	'plan-mapping-retired': { status: 409, message: 'That plan is no longer offered. Choose another plan.' },
	'stripe-not-configured': { status: 409, message: 'Payments are not set up for this service yet, so no plan can be bought.' },
	forbidden: { status: 403, message: 'Your account is not allowed to buy a plan here.' },
}

/** Formats a price in the currency's minor units, such as 1000 usd, as "$10.00". */
function formatPrice(unitAmount: number | null, currency: string): string | null {
	if (unitAmount === null) return null
	const format = new Intl.NumberFormat('en', { style: 'currency', currency: currency.toUpperCase() })
	const minorUnits = format.resolvedOptions().maximumFractionDigits ?? 2
	return format.format(unitAmount / 10 ** minorUnits)
}

function toPlan(mapping: PlanMapping): UpgradePlan {
	return {
		id: mapping.id,
		name: mapping.name,
		price: formatPrice(mapping.unitAmount, mapping.currency),
		interval: mapping.interval,
	}
}

const HOST_PATTERN = /^[A-Za-z0-9.-]+(:\d{1,5})?$/

/**
 * The origin the user came from. Behind portcullis it is the forwarded host,
 * with the forwarded scheme (https unless the edge said http); a direct
 * request falls back to its own origin. A malformed header is ignored.
 */
function returnOrigin(request: Request, url: URL): string {
	const host = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
	if (!host || !HOST_PATTERN.test(host)) return url.origin
	const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
	const scheme = proto === 'http' ? 'http' : 'https'
	return `${scheme}://${host}`
}

export const load: PageServerLoad = async ({ locals }) => {
	const session = requireSession(locals.session)
	if (!session.accountId) {
		return { plans: [] as UpgradePlan[], notice: NO_ACCOUNT_MESSAGE }
	}
	let mappings: PlanMapping[]
	try {
		mappings = await locals.clients.keep.listPlanMappings(session.tenantSlug, 'active')
	} catch (err) {
		throwUpstreamError(err)
	}
	return { plans: mappings.filter((m) => m.status === 'active').map(toPlan), notice: null }
}

export const actions: Actions = {
	default: async ({ request, locals, url }) => {
		const session = requireSession(locals.session)
		if (!session.accountId) {
			return fail(403, { formError: NO_ACCOUNT_MESSAGE })
		}
		const form = await request.formData()
		const planMappingId = String(form.get('planMappingId') ?? '').trim()
		if (!planMappingId) {
			return fail(400, { formError: 'Choose a plan.' })
		}

		// Web builds both return URLs itself and never takes them from the
		// form: keep hands them to Stripe unchecked.
		const origin = returnOrigin(request, url)
		let checkoutUrl: string
		try {
			const checkout = await locals.clients.keep.createCheckoutSession(session.tenantSlug, {
				planMappingId,
				scope: { account: session.accountId },
				successUrl: `${origin}${SUCCESS_PATH}`,
				cancelUrl: `${origin}${CANCELLED_PATH}`,
			})
			checkoutUrl = checkout.url
		} catch (err) {
			if (err instanceof CheckoutSessionError) {
				const failure = CHECKOUT_FAILURES[err.reason]
				return fail(failure.status, { formError: failure.message })
			}
			return failUpstream(err)
		}
		redirect(303, checkoutUrl, { external: [STRIPE_CHECKOUT_ORIGIN] })
	},
}
