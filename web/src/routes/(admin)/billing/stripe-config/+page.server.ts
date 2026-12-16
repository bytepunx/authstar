import { fail } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { requireSection } from '$lib/server/guard'
import { KeepRequestError } from '$lib/server/clients/keep'
import { throwUpstreamError } from '$lib/server/upstream-error'

export const load: PageServerLoad = async ({ locals }) => {
	const session = requireSection(locals.session, 'billing')
	try {
		const config = await locals.clients.keep.getStripeConfig(session.tenantSlug)
		return { configured: config?.configured ?? false }
	} catch (err) {
		throwUpstreamError(err)
	}
}

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const session = requireSection(locals.session, 'billing')
		const form = await request.formData()

		const secretKey = String(form.get('secretKey') ?? '').trim()
		const webhookSecret = String(form.get('webhookSecret') ?? '').trim()

		const fieldErrors: Record<string, string> = {}
		if (!secretKey) fieldErrors.secretKey = 'Stripe secret key is required'
		if (!webhookSecret) fieldErrors.webhookSecret = 'webhook signing secret is required'
		if (Object.keys(fieldErrors).length > 0) {
			return fail(400, { fieldErrors })
		}

		try {
			await locals.clients.keep.setStripeConfig(session.tenantSlug, { secretKey, webhookSecret })
			return { success: true }
		} catch (err) {
			if (err instanceof KeepRequestError) {
				// A keep 5xx means keep could not check the key with Stripe
				// (keep answers 502 then, I-0085), not that the key is wrong.
				if (err.status >= 500) {
					return fail(502, {
						formError: 'keep could not reach Stripe to check this key -- nothing was saved, try again in a moment',
					})
				}
				return fail(400, {
					formError: 'keep rejected this key -- check it against the tenant\'s actual Stripe account and try again',
				})
			}
			throw err
		}
	},
}
