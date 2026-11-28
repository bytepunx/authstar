import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import ActiveUsersTile from '../../src/lib/components/ActiveUsersTile.svelte'
import RevenueSummaryTile from '../../src/lib/components/RevenueSummaryTile.svelte'
import RecentActivityTile from '../../src/lib/components/RecentActivityTile.svelte'

// Story web/002's three Overview tiles, each rendered from the streamed
// promise the page's load returns: loading while it is pending, its data once
// it resolves loaded, and an explicit "unavailable" once it resolves so.

const pending = <T,>() => new Promise<T>(() => {})
const loaded = <T,>(data: T) => Promise.resolve({ state: 'loaded' as const, data })
const unavailable = () => Promise.resolve({ state: 'unavailable' as const })

describe('ActiveUsersTile.svelte', () => {
	it('shows a loading state while chronicle has not answered', () => {
		render(ActiveUsersTile, { result: pending() })
		expect(screen.getByTestId('tile-loading')).toBeInTheDocument()
	})

	it('shows the compact chart\'s headline and sparkline once loaded, and links to the Analytics chart', async () => {
		render(ActiveUsersTile, {
			result: loaded([
				{ period: '2026-11-01', count: 12 },
				{ period: '2026-11-02', count: 1500 },
			]),
		})
		expect((await screen.findByTestId('active-users-headline')).textContent).toContain('1,500')
		expect(screen.getByTestId('active-users-sparkline')).toBeInTheDocument()
		expect(screen.queryByTestId('tile-loading')).toBeNull()
		expect(screen.getByRole('link', { name: 'View analytics' })).toHaveAttribute('href', '/analytics#active-users')
	})

	it('shows unavailable when chronicle failed', async () => {
		render(ActiveUsersTile, { result: unavailable() })
		expect((await screen.findByTestId('tile-unavailable')).textContent).toContain('Unavailable')
		expect(screen.queryByTestId('active-users-headline')).toBeNull()
	})
})

describe('RevenueSummaryTile.svelte', () => {
	const summary = { mrr: 123456, activeCount: 7, byStatus: { active: 7, past_due: 1 }, byPlan: { Basic: 3, Growth: 5 } }

	it('shows a loading state while keep has not answered', () => {
		render(RevenueSummaryTile, { result: pending() })
		expect(screen.getByTestId('tile-loading')).toBeInTheDocument()
	})

	it('shows MRR from minor units, the active count, and counts by status and plan once loaded', async () => {
		render(RevenueSummaryTile, { result: loaded(summary) })
		expect((await screen.findByTestId('revenue-mrr')).textContent).toBe('1,234.56')
		expect(screen.getByTestId('revenue-active').textContent).toContain('7 active subscriptions')
		expect(screen.getAllByTestId('revenue-status').map((s) => s.textContent)).toEqual(['active: 7', 'past_due: 1'])
		expect(screen.getAllByTestId('revenue-plan').map((s) => s.textContent)).toEqual(['Basic: 3', 'Growth: 5'])
		expect(screen.getByRole('link', { name: 'View billing' })).toHaveAttribute('href', '/billing')
	})

	it('shows unavailable when keep failed', async () => {
		render(RevenueSummaryTile, { result: unavailable() })
		expect(await screen.findByTestId('tile-unavailable')).toBeInTheDocument()
		expect(screen.queryByTestId('revenue-mrr')).toBeNull()
	})
})

describe('RecentActivityTile.svelte', () => {
	const entries = [
		{
			timestamp: '2026-11-27T10:00:00.000Z',
			actorType: 'application',
			actorId: 'app-1',
			eventType: 'application.created',
			summary: "Application 'Widget Co' created",
			actingAs: null,
		},
		{
			timestamp: '2026-11-27T09:00:00.000Z',
			actorType: 'account',
			actorId: 'acct-1',
			eventType: 'account.suspended',
			summary: 'Account suspended',
			actingAs: 'operator:ops@example.com',
		},
	]

	it('shows a loading state while tower has not answered', () => {
		render(RecentActivityTile, { result: pending() })
		expect(screen.getByTestId('tile-loading')).toBeInTheDocument()
	})

	it('lists each entry with its time, and the acting-as label only where tower gives one', async () => {
		render(RecentActivityTile, { result: loaded(entries) })
		const items = await screen.findAllByTestId('activity-entry')
		expect(items).toHaveLength(2)
		expect(items[0].textContent).toContain("Application 'Widget Co' created")
		expect(items[0].querySelector('time')).toHaveAttribute('datetime', '2026-11-27T10:00:00.000Z')
		expect(screen.getAllByTestId('activity-acting-as').map((a) => a.textContent)).toEqual([
			'· acting as operator:ops@example.com',
		])
	})

	it('says there is no activity for an empty feed', async () => {
		render(RecentActivityTile, { result: loaded([]) })
		expect(await screen.findByTestId('activity-empty')).toBeInTheDocument()
	})

	it('shows unavailable when tower failed', async () => {
		render(RecentActivityTile, { result: unavailable() })
		expect(await screen.findByTestId('tile-unavailable')).toBeInTheDocument()
		expect(screen.queryByTestId('activity-entry')).toBeNull()
	})
})
