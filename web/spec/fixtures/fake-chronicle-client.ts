import { vi, type Mock } from 'vitest'
import {
	ChronicleRequestError,
	type ActiveUsersQuery,
	type ActiveUsersReport,
	type AuthFunnelReport,
	type ChronicleClient,
	type ReportRange,
} from '../../src/lib/server/clients/chronicle'

// The behavior tier's fake chronicle: an in-memory object satisfying
// `ChronicleClient` directly, no HTTP, after fake-tower-client.ts. The
// integration tier points the real client at fake-chronicle-server.ts instead.

export interface FakeChronicleClientOptions {
	activeUsers?: ActiveUsersReport
	authFunnel?: AuthFunnelReport
	/** Force every call to fail with this status, as chronicle does when it is down (500). */
	failWithStatus?: number
}

export function createFakeChronicleClient(options: FakeChronicleClientOptions = {}) {
	const activeUsers = options.activeUsers ?? fakeActiveUsersReport()
	const authFunnel = options.authFunnel ?? fakeAuthFunnelReport()

	const client: ChronicleClient = {
		getActiveUsers: vi.fn(async (_tenantSlug: string, query: ActiveUsersQuery) => ({
			...activeUsers,
			granularity: query.granularity,
		})),
		getAuthFunnel: vi.fn(async (_tenantSlug: string, _query: ReportRange) => authFunnel),
	}

	if (options.failWithStatus !== undefined) {
		const status = options.failWithStatus
		for (const method of Object.values(client)) {
			(method as unknown as Mock).mockRejectedValue(new ChronicleRequestError(`chronicle: fake -> ${status}`, status))
		}
	}

	return client
}

export function fakeActiveUsersReport(overrides: Partial<ActiveUsersReport> = {}): ActiveUsersReport {
	return {
		granularity: 'day',
		buckets: [
			{ bucket: '2026-11-01', uniqueUsers: 12 },
			{ bucket: '2026-11-02', uniqueUsers: 15 },
			{ bucket: '2026-11-03', uniqueUsers: 9 },
		],
		...overrides,
	}
}

export function fakeAuthFunnelReport(overrides: Partial<AuthFunnelReport> = {}): AuthFunnelReport {
	return {
		byProvider: [
			{ idp: 'google', succeeded: 40, failed: 3 },
			{ idp: 'github', succeeded: 22, failed: 5 },
		],
		failureReasons: [
			{ reason: 'idp_error', count: 5 },
			{ reason: 'denied', count: 3 },
		],
		signupConversion: { signups: 6, logins: 62, rate: 6 / 62 },
		inviteRedemptions: { count: 2, note: 'redemption count only; chronicle never sees issuance' },
		...overrides,
	}
}
