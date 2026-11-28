// Server-side chronicle client, shaped like clients/tower.ts and keep.ts:
// web calls chronicle's reporting API (ADR 0036) server-side only, with the
// internal JWT the request itself carried (Story 001), and chronicle checks
// `analytics:read` on it (ADR 0059). The Overview's Active Users tile and the
// Analytics section's Active Users screen share `getActiveUsers`, one
// mechanism with two renderings (ADR 0059, ADR 0061).
//
// The response types mirror what chronicle's `active-users` and `auth-funnel`
// routes return (chronicle/src/lib/types.ts).

/** A report's time bucket size. */
export type Granularity = 'day' | 'week' | 'month'

/** One bucket of the active-users report: its start and the distinct users in it. */
export interface ActiveUsersBucket {
	bucket: string
	uniqueUsers: number
}

/** Chronicle's active-users report. */
export interface ActiveUsersReport {
	granularity: Granularity
	buckets: ActiveUsersBucket[]
}

/** Login successes and failures for one identity provider; `idp` is null for events that carry none. */
export interface AuthFunnelProviderCounts {
	idp: string | null
	succeeded: number
	failed: number
}

/** Failed logins of one reason category. */
export interface AuthFunnelFailureReason {
	reason: string
	count: number
}

/** Chronicle's auth-funnel report. */
export interface AuthFunnelReport {
	byProvider: AuthFunnelProviderCounts[]
	failureReasons: AuthFunnelFailureReason[]
	signupConversion: {
		signups: number
		logins: number
		rate: number | null
	}
	/** A count only: chronicle sees redemptions, never issuance, so it has no rate. */
	inviteRedemptions: {
		count: number
		note: string
	}
}

/** The date range and optional application every report takes; dates are ISO 8601. */
export interface ReportRange {
	from: string
	to: string
	application?: string
}

/** The active-users report's query: a range and a bucket size. */
export interface ActiveUsersQuery extends ReportRange {
	granularity: Granularity
}

/** A chronicle request that answered with a non-2xx status. */
export class ChronicleRequestError extends Error {
	constructor(
		message: string,
		public readonly status: number,
		public readonly body?: unknown,
	) {
		super(message)
	}
}

/** The reports web reads from chronicle. */
export interface ChronicleClient {
	getActiveUsers(tenantSlug: string, query: ActiveUsersQuery): Promise<ActiveUsersReport>
	getAuthFunnel(tenantSlug: string, query: ReportRange): Promise<AuthFunnelReport>
}

export interface CreateChronicleClientOptions {
	baseUrl: string
	authorization: string | null
	fetch: typeof globalThis.fetch
}

/** Builds a chronicle client that forwards `authorization` as a bearer token. */
export function createChronicleClient(options: CreateChronicleClientOptions): ChronicleClient {
	const { baseUrl, authorization, fetch: fetchImpl } = options

	async function get<T>(path: string, query: Record<string, string | undefined>): Promise<T> {
		const params = new URLSearchParams()
		for (const [key, value] of Object.entries(query)) {
			if (value !== undefined && value !== '') params.set(key, value)
		}
		const target = `${path}?${params.toString()}`
		const response = await fetchImpl(`${baseUrl}${target}`, {
			method: 'GET',
			headers: authorization ? { authorization: `Bearer ${authorization}` } : {},
		})
		if (!response.ok) {
			let parsedBody: unknown
			try {
				parsedBody = await response.json()
			} catch {
				parsedBody = undefined
			}
			throw new ChronicleRequestError(`chronicle: GET ${path} -> ${response.status}`, response.status, parsedBody)
		}
		return (await response.json()) as T
	}

	function reportPath(tenantSlug: string, report: string): string {
		return `/tenants/${encodeURIComponent(tenantSlug)}/analytics/reports/${report}`
	}

	return {
		getActiveUsers(tenantSlug, { from, to, granularity, application }) {
			return get(reportPath(tenantSlug, 'active-users'), { from, to, granularity, application })
		},
		getAuthFunnel(tenantSlug, { from, to, application }) {
			return get(reportPath(tenantSlug, 'auth-funnel'), { from, to, application })
		},
	}
}
