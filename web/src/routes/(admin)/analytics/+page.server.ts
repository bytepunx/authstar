import type { PageServerLoad } from './$types'
import { requireSection } from '$lib/server/guard'
import type { ActiveUsersReport, AuthFunnelReport, Granularity } from '$lib/server/clients/chronicle'
import type { ActiveUsersPoint } from '$lib/components/ActiveUsersChart.svelte'
import type { AuthFunnelFailure, AuthFunnelProvider } from '$lib/components/AuthFunnelChart.svelte'

// The Analytics section (ADR 0059, story web/007): chronicle's auth-funnel
// and active-users reports for a date range and an optional application.
// The active-users call is the same client method the Overview's tile uses
// (ADR 0059: one mechanism, two renderings). Each report is fetched on its
// own, so a failing one shows "unavailable" on its own chart and never fails
// the page or the other chart. Explore, CSV export, and "data as of" are
// outside S-0012.

const GRANULARITIES: readonly Granularity[] = ['day', 'week', 'month']
const DEFAULT_DAYS = 30
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** The report range the page shows, as its query string gives it or by default. */
export interface AnalyticsRange {
	from: string
	to: string
	granularity: Granularity
	application: string
}

export type ActiveUsersSection = { state: 'loaded'; series: ActiveUsersPoint[] } | { state: 'unavailable' }

export type AuthFunnelSection =
	| {
			state: 'loaded'
			providers: AuthFunnelProvider[]
			failureReasons: AuthFunnelFailure[]
			signupConversion: { signups: number; logins: number }
			redemptions: number
	  }
	| { state: 'unavailable' }

function isoDate(d: Date): string {
	return d.toISOString().slice(0, 10)
}

function validDate(value: string | null): value is string {
	return value !== null && DATE.test(value) && !Number.isNaN(Date.parse(value))
}

// Reads the range from the query string: the last 30 days ending today,
// daily, tenant-wide, unless it says otherwise. Not exported: SvelteKit
// refuses a +page.server.ts export it does not know.
function analyticsRange(params: URLSearchParams, today: Date = new Date()): AnalyticsRange {
	const to = validDate(params.get('to')) ? (params.get('to') as string) : isoDate(today)
	const defaultFrom = new Date(Date.parse(to) - (DEFAULT_DAYS - 1) * 24 * 60 * 60 * 1000)
	const from = validDate(params.get('from')) ? (params.get('from') as string) : isoDate(defaultFrom)
	const requested = params.get('granularity')
	const granularity = GRANULARITIES.find((g) => g === requested) ?? 'day'
	const application = params.get('application')?.trim() ?? ''
	return { from, to, granularity, application }
}

function activeUsersSection(report: ActiveUsersReport): ActiveUsersSection {
	return { state: 'loaded', series: report.buckets.map((b) => ({ period: b.bucket, count: b.uniqueUsers })) }
}

function authFunnelSection(report: AuthFunnelReport): AuthFunnelSection {
	return {
		state: 'loaded',
		providers: report.byProvider.map((p) => ({ provider: p.idp ?? 'unknown', succeeded: p.succeeded, failed: p.failed })),
		failureReasons: report.failureReasons,
		signupConversion: { signups: report.signupConversion.signups, logins: report.signupConversion.logins },
		redemptions: report.inviteRedemptions.count,
	}
}

// This load is the boundary where a chronicle failure is handled, so it logs
// it here, once (logging.md), and shows the chart unavailable. The message
// is the client's own (method, path, status), never the response body.
function logUnavailable(report: string, err: unknown): void {
	const status = typeof (err as { status?: unknown })?.status === 'number' ? (err as { status: number }).status : undefined
	console.log(
		JSON.stringify({
			ts: new Date().toISOString(),
			level: 'warn',
			component: 'web',
			msg: 'analytics report unavailable',
			service: 'chronicle',
			report,
			status,
			err: err instanceof Error ? err.message : String(err),
		}),
	)
}

async function settle<T, S>(report: string, call: () => Promise<T>, map: (value: T) => S): Promise<S | { state: 'unavailable' }> {
	try {
		return map(await call())
	} catch (err) {
		logUnavailable(report, err)
		return { state: 'unavailable' }
	}
}

// Chronicle's range is a pair of ISO 8601 date-times, both inclusive
// (`timestamp BETWEEN from AND to`). The page's range is whole UTC days, so
// `to` is sent as the end of its day: a bare date would be its midnight and
// leave that day's events out, today's included.
function reportBounds(range: AnalyticsRange): { from: string; to: string } {
	return { from: `${range.from}T00:00:00.000Z`, to: `${range.to}T23:59:59.999Z` }
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const session = requireSection(locals.session, 'analytics')
	const range = analyticsRange(url.searchParams)
	const { from, to } = reportBounds(range)
	const application = range.application || undefined
	const chronicle = locals.clients.chronicle

	const [authFunnel, activeUsers] = await Promise.all([
		settle(
			'auth-funnel',
			() => chronicle.getAuthFunnel(session.tenantSlug, { from, to, application }),
			authFunnelSection,
		),
		settle(
			'active-users',
			() =>
				chronicle.getActiveUsers(session.tenantSlug, {
					from,
					to,
					granularity: range.granularity,
					application,
				}),
			activeUsersSection,
		),
	])

	return { range, authFunnel: authFunnel as AuthFunnelSection, activeUsers: activeUsers as ActiveUsersSection }
}
