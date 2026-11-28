import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { isHttpError } from '@sveltejs/kit'
import { load } from '../../src/routes/(admin)/analytics/+page.server'
import { ChronicleRequestError } from '../../src/lib/server/clients/chronicle'
import { createFakeChronicleClient } from '../fixtures/fake-chronicle-client'
import { fakeSession } from '../fixtures/fake-session'

// The Analytics section's load (ADR 0059, story web/007, S-0012): chronicle's
// auth-funnel and active-users reports for the query's range, each degrading
// to "unavailable" on its own.

type LoadEvent = Parameters<typeof load>[0]
type AnalyticsData = Exclude<Awaited<ReturnType<typeof load>>, void>

async function runLoad(options: { query?: string; permissions?: string[]; chronicle?: ReturnType<typeof createFakeChronicleClient> }) {
	const chronicle = options.chronicle ?? createFakeChronicleClient()
	const session = fakeSession({ permissions: options.permissions ?? ['analytics:read'] })
	const data = (await load({
		locals: { session, clients: { chronicle } },
		url: new URL(`http://acme.example.com/analytics${options.query ?? ''}`),
	} as unknown as LoadEvent)) as AnalyticsData
	return { data, chronicle }
}

let log: MockInstance

beforeEach(() => {
	vi.useFakeTimers()
	vi.setSystemTime(new Date('2026-11-27T12:00:00Z'))
	log = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
	vi.useRealTimers()
	log.mockRestore()
})

describe('analytics load', () => {
	it('defaults to the last 30 days ending today, daily, tenant-wide', async () => {
		const { data, chronicle } = await runLoad({})

		expect(data.range).toEqual({ from: '2026-10-29', to: '2026-11-27', granularity: 'day', application: '' })
		expect(chronicle.getAuthFunnel).toHaveBeenCalledWith('acme', { from: '2026-10-29T00:00:00.000Z', to: '2026-11-27T23:59:59.999Z', application: undefined })
		expect(chronicle.getActiveUsers).toHaveBeenCalledWith('acme', {
			from: '2026-10-29T00:00:00.000Z',
			to: '2026-11-27T23:59:59.999Z',
			granularity: 'day',
			application: undefined,
		})
	})

	it('maps the reports to the charts\' props', async () => {
		const chronicle = createFakeChronicleClient()
		;(chronicle.getAuthFunnel as unknown as MockInstance).mockResolvedValue({
			byProvider: [
				{ idp: 'google', succeeded: 40, failed: 3 },
				{ idp: null, succeeded: 1, failed: 0 },
			],
			failureReasons: [{ reason: 'denied', count: 3 }],
			signupConversion: { signups: 6, logins: 41, rate: 6 / 41 },
			inviteRedemptions: { count: 2, note: 'count only' },
		})
		const { data } = await runLoad({ chronicle })

		expect(data.authFunnel).toEqual({
			state: 'loaded',
			providers: [
				{ provider: 'google', succeeded: 40, failed: 3 },
				{ provider: 'unknown', succeeded: 1, failed: 0 },
			],
			failureReasons: [{ reason: 'denied', count: 3 }],
			signupConversion: { signups: 6, logins: 41 },
			redemptions: 2,
		})
		expect(data.activeUsers).toEqual({
			state: 'loaded',
			series: [
				{ period: '2026-11-01', count: 12 },
				{ period: '2026-11-02', count: 15 },
				{ period: '2026-11-03', count: 9 },
			],
		})
	})

	it('reads the range, granularity, and application from the query', async () => {
		const { data, chronicle } = await runLoad({ query: '?from=2026-09-01&to=2026-09-30&granularity=week&application=loci' })

		expect(data.range).toEqual({ from: '2026-09-01', to: '2026-09-30', granularity: 'week', application: 'loci' })
		expect(chronicle.getAuthFunnel).toHaveBeenCalledWith('acme', { from: '2026-09-01T00:00:00.000Z', to: '2026-09-30T23:59:59.999Z', application: 'loci' })
		expect(chronicle.getActiveUsers).toHaveBeenCalledWith('acme', {
			from: '2026-09-01T00:00:00.000Z',
			to: '2026-09-30T23:59:59.999Z',
			granularity: 'week',
			application: 'loci',
		})
	})

	it('falls back to the defaults for an invalid granularity or date', async () => {
		const { data } = await runLoad({ query: '?from=yesterday&to=2026-13-45&granularity=hour' })

		expect(data.range).toEqual({ from: '2026-10-29', to: '2026-11-27', granularity: 'day', application: '' })
	})

	it('refuses an account without analytics:read with a 403, calling chronicle never', async () => {
		const chronicle = createFakeChronicleClient()
		try {
			await runLoad({ permissions: ['billing:read'], chronicle })
			expect.unreachable('expected load to throw a 403')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(403)
		}
		expect(chronicle.getAuthFunnel).not.toHaveBeenCalled()
		expect(chronicle.getActiveUsers).not.toHaveBeenCalled()
	})

	it('shows both charts unavailable when chronicle is down, without failing the page', async () => {
		const { data } = await runLoad({ chronicle: createFakeChronicleClient({ failWithStatus: 500 }) })

		expect(data.authFunnel).toEqual({ state: 'unavailable' })
		expect(data.activeUsers).toEqual({ state: 'unavailable' })
		const events = log.mock.calls.map(([line]) => JSON.parse(line as string))
		expect(events.map((e) => [e.level, e.service, e.report, e.status])).toEqual([
			['warn', 'chronicle', 'auth-funnel', 500],
			['warn', 'chronicle', 'active-users', 500],
		])
	})

	it('leaves the other chart rendered when one report fails', async () => {
		const chronicle = createFakeChronicleClient()
		;(chronicle.getAuthFunnel as unknown as MockInstance).mockRejectedValue(new ChronicleRequestError('chronicle: GET auth-funnel -> 403', 403))
		const { data } = await runLoad({ chronicle })

		expect(data.authFunnel).toEqual({ state: 'unavailable' })
		expect(data.activeUsers.state).toBe('loaded')
	})
})
