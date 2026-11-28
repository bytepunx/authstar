import type { PageServerLoad } from './$types'
import { requireSession } from '$lib/server/guard'
import type { ActiveUsersPoint } from '$lib/components/ActiveUsersChart.svelte'
import type { RevenueSummary } from '$lib/server/clients/keep'
import type { ActivityEntry } from '$lib/server/clients/tower'

// Story web/002 and ADR-0061: the Overview is three tiles, each present only
// when the session holds its permission, each loaded from its own source.
// Every tile's data is an unawaited promise, so SvelteKit streams it and the
// page shows a loading state first; each promise catches its own source's
// failure and resolves `{ state: 'unavailable' }`, so one failing source never
// fails the page or another tile.

/** A tile's streamed result: its data, or unavailable when its source failed. */
export type TileResult<T> = { state: 'loaded'; data: T } | { state: 'unavailable' }

/** The Active Users tile's period: the last 30 days, in daily buckets, tenant-wide. */
export const _ACTIVE_USERS_DAYS = 30
/** Recent Activity shows this many of tower's newest entries. */
export const _RECENT_ACTIVITY_LIMIT = 20

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** The Active Users tile's date range ending at `now`, as chronicle's ISO 8601 date-times. */
export function _activeUsersPeriod(now: Date): { from: string; to: string } {
	return { from: new Date(now.getTime() - _ACTIVE_USERS_DAYS * MS_PER_DAY).toISOString(), to: now.toISOString() }
}

function logTileFailure(tile: string, err: unknown): void {
	// One JSON event per line on stdout (logging.md), at the boundary that
	// handles the failure; the message is the client's own (method, path,
	// status), never a response body.
	console.log(
		JSON.stringify({
			ts: new Date().toISOString(),
			level: 'warn',
			component: 'web',
			msg: 'overview tile source failed',
			tile,
			err: err instanceof Error ? err.message : String(err),
		}),
	)
}

async function tile<T>(name: string, source: () => Promise<T>): Promise<TileResult<T>> {
	try {
		return { state: 'loaded', data: await source() }
	} catch (err) {
		logTileFailure(name, err)
		return { state: 'unavailable' }
	}
}

export const load: PageServerLoad = async ({ locals }) => {
	const session = requireSession(locals.session)
	const { tenantSlug, permissions } = session
	const { chronicle, keep, tower } = locals.clients

	const tiles: {
		activeUsers?: Promise<TileResult<ActiveUsersPoint[]>>
		revenueSummary?: Promise<TileResult<RevenueSummary>>
		recentActivity?: Promise<TileResult<ActivityEntry[]>>
	} = {}

	if (permissions.includes('analytics:read')) {
		tiles.activeUsers = tile('active-users', async () => {
			const report = await chronicle.getActiveUsers(tenantSlug, { ..._activeUsersPeriod(new Date()), granularity: 'day' })
			return report.buckets.map((b) => ({ period: b.bucket, count: b.uniqueUsers }))
		})
	}
	if (permissions.includes('billing:read')) {
		tiles.revenueSummary = tile('revenue-summary', () => keep.getRevenueSummary(tenantSlug))
	}
	if (permissions.includes('activity:read')) {
		tiles.recentActivity = tile('recent-activity', async () => {
			const page = await tower.listActivity(tenantSlug, { limit: _RECENT_ACTIVITY_LIMIT })
			return page.data
		})
	}

	return { tiles }
}
