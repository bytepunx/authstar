import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { isHttpError } from '@sveltejs/kit'
import { _activeUsersPeriod, load, _RECENT_ACTIVITY_LIMIT, _ACTIVE_USERS_DAYS } from '../../src/routes/(admin)/+page.server'
import { createFakeChronicleClient, fakeActiveUsersReport } from '../fixtures/fake-chronicle-client'
import { createFakeKeepClient, fakeRevenueSummary } from '../fixtures/fake-keep-client'
import { createFakeTowerClient, fakeActivityEntry } from '../fixtures/fake-tower-client'
import { fakeSession } from '../fixtures/fake-session'
import { ChronicleRequestError } from '../../src/lib/server/clients/chronicle'
import { KeepRequestError } from '../../src/lib/server/clients/keep'
import { TowerRequestError } from '../../src/lib/server/clients/tower'

// Behavior tier for story web/002's Overview: one tile per permission the
// session holds, each streamed from its own fake source, each resolving
// unavailable on its own source's failure without failing the page.

const ALL = ['analytics:read', 'billing:read', 'activity:read']

type Clients = {
	chronicle: ReturnType<typeof createFakeChronicleClient>
	keep: ReturnType<typeof createFakeKeepClient>
	tower: ReturnType<typeof createFakeTowerClient>
}

function clients(overrides: Partial<Clients> = {}): Clients {
	return {
		chronicle: createFakeChronicleClient(),
		keep: createFakeKeepClient(),
		tower: createFakeTowerClient({ activity: [fakeActivityEntry()] }),
		...overrides,
	}
}

async function runLoad(permissions: string[], c: Clients = clients()) {
	const session = fakeSession({ permissions })
	const result = await load({ locals: { session, clients: c } } as unknown as Parameters<typeof load>[0])
	return result as Exclude<typeof result, void>
}

let log: MockInstance

beforeEach(() => {
	log = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
	log.mockRestore()
})

describe('Overview load: Active Users tile', () => {
	it('is present with chronicle\'s buckets as the chart series, read tenant-wide by day', async () => {
		const c = clients()
		const { tiles } = await runLoad(['analytics:read'], c)

		expect(await tiles.activeUsers).toEqual({
			state: 'loaded',
			data: fakeActiveUsersReport().buckets.map((b) => ({ period: b.bucket, count: b.uniqueUsers })),
		})
		expect(c.chronicle.getActiveUsers).toHaveBeenCalledWith('acme', expect.objectContaining({ granularity: 'day' }))
		const query = vi.mocked(c.chronicle.getActiveUsers).mock.calls[0][1]
		expect(query.application).toBeUndefined()
	})

	it('is unavailable when chronicle fails', async () => {
		const { tiles } = await runLoad(['analytics:read'], clients({ chronicle: createFakeChronicleClient({ failWithStatus: 500 }) }))
		expect(await tiles.activeUsers).toEqual({ state: 'unavailable' })
	})

	it('is absent without analytics:read, and chronicle is not called', async () => {
		const c = clients()
		const { tiles } = await runLoad(['billing:read', 'activity:read'], c)
		expect(tiles.activeUsers).toBeUndefined()
		expect(c.chronicle.getActiveUsers).not.toHaveBeenCalled()
	})

	it('covers the last 30 days ending now', () => {
		const now = new Date('2026-11-27T12:00:00.000Z')
		expect(_activeUsersPeriod(now)).toEqual({ from: '2026-10-28T12:00:00.000Z', to: '2026-11-27T12:00:00.000Z' })
		expect(_ACTIVE_USERS_DAYS).toBe(30)
	})
})

describe('Overview load: Revenue Summary tile', () => {
	it('is present with keep\'s revenue summary', async () => {
		const c = clients()
		const { tiles } = await runLoad(['billing:read'], c)
		expect(await tiles.revenueSummary).toEqual({ state: 'loaded', data: fakeRevenueSummary() })
		expect(c.keep.getRevenueSummary).toHaveBeenCalledWith('acme')
	})

	it('is unavailable when keep fails', async () => {
		const keep = createFakeKeepClient({ revenueSummaryError: new KeepRequestError('keep: GET /revenue-summary -> 502', 502) })
		const { tiles } = await runLoad(['billing:read'], clients({ keep }))
		expect(await tiles.revenueSummary).toEqual({ state: 'unavailable' })
	})

	it('is absent without billing:read, even with billing:manage', async () => {
		const c = clients()
		const { tiles } = await runLoad(['billing:manage'], c)
		expect(tiles.revenueSummary).toBeUndefined()
		expect(c.keep.getRevenueSummary).not.toHaveBeenCalled()
	})
})

describe('Overview load: Recent Activity tile', () => {
	it('is present with tower\'s newest entries, at most 20', async () => {
		const activity = Array.from({ length: 25 }, (_, i) => fakeActivityEntry({ summary: `entry ${i}` }))
		const c = clients({ tower: createFakeTowerClient({ activity }) })
		const { tiles } = await runLoad(['activity:read'], c)

		const result = await tiles.recentActivity
		expect(result?.state).toBe('loaded')
		if (result?.state === 'loaded') expect(result.data).toEqual(activity.slice(0, _RECENT_ACTIVITY_LIMIT))
		expect(c.tower.listActivity).toHaveBeenCalledWith('acme', { limit: 20 })
	})

	it('is unavailable when tower fails', async () => {
		const tower = createFakeTowerClient({ activityError: new TowerRequestError('tower: GET /activity -> 500', 500) })
		const { tiles } = await runLoad(['activity:read'], clients({ tower }))
		expect(await tiles.recentActivity).toEqual({ state: 'unavailable' })
	})

	it('is absent without activity:read', async () => {
		const c = clients()
		const { tiles } = await runLoad(['analytics:read'], c)
		expect(tiles.recentActivity).toBeUndefined()
		expect(c.tower.listActivity).not.toHaveBeenCalled()
	})
})

describe('Overview load: the page as a whole', () => {
	it('has no tiles for an account with none of the three permissions, and calls no source', async () => {
		const c = clients()
		const { tiles } = await runLoad(['applications:manage'], c)
		expect(tiles).toEqual({})
		expect(c.chronicle.getActiveUsers).not.toHaveBeenCalled()
		expect(c.keep.getRevenueSummary).not.toHaveBeenCalled()
		expect(c.tower.listActivity).not.toHaveBeenCalled()
	})

	it('keeps the other two tiles when one source fails, and logs the failure once', async () => {
		const chronicle = createFakeChronicleClient()
		vi.mocked(chronicle.getActiveUsers).mockRejectedValue(new ChronicleRequestError('chronicle: GET /active-users -> 503', 503))
		const { tiles } = await runLoad(ALL, clients({ chronicle }))

		expect(await tiles.activeUsers).toEqual({ state: 'unavailable' })
		expect((await tiles.revenueSummary)?.state).toBe('loaded')
		expect((await tiles.recentActivity)?.state).toBe('loaded')

		expect(log).toHaveBeenCalledTimes(1)
		const event = JSON.parse(log.mock.calls[0][0] as string)
		expect(event).toMatchObject({ level: 'warn', component: 'web', tile: 'active-users' })
		expect(event.err).toContain('503')
	})

	it('returns before any source answers, so each tile streams', async () => {
		let release!: () => void
		const gate = new Promise<void>((resolve) => (release = resolve))
		const keep = createFakeKeepClient()
		vi.mocked(keep.getRevenueSummary).mockImplementation(async () => {
			await gate
			return fakeRevenueSummary()
		})
		const { tiles } = await runLoad(['billing:read'], clients({ keep }))

		expect(tiles.revenueSummary).toBeInstanceOf(Promise)
		release()
		expect((await tiles.revenueSummary)?.state).toBe('loaded')
	})

	it('401s without a session', async () => {
		try {
			await load({ locals: { session: null, clients: clients() } } as unknown as Parameters<typeof load>[0])
			expect.unreachable('expected load to throw a 401')
		} catch (err) {
			expect(isHttpError(err)).toBe(true)
			if (isHttpError(err)) expect(err.status).toBe(401)
		}
	})
})
