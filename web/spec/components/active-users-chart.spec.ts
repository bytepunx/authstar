import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import ActiveUsersChart from '../../src/lib/components/ActiveUsersChart.svelte'

// ADR-0059/ADR-0061: one component, two renderings of the active-users
// series -- the Analytics section's full chart and the Overview tile's
// compact headline and sparkline.

const series = [
	{ period: '2026-11-01', count: 12 },
	{ period: '2026-11-02', count: 30 },
	{ period: '2026-11-03', count: 1234 },
]

describe('ActiveUsersChart.svelte', () => {
	it('renders the full chart with a labelled SVG, axis labels, and one row per period', () => {
		render(ActiveUsersChart, { series })

		const chart = screen.getByTestId('active-users-chart')
		const svg = chart.querySelector('svg')!
		expect(svg).toHaveAttribute('role', 'img')
		expect(svg.querySelector('title')?.textContent).toBe('Active users per period')
		expect(svg.querySelector('polyline')?.getAttribute('points')?.split(' ')).toHaveLength(3)
		expect(screen.getAllByTestId('active-users-x-label').map((l) => l.textContent)).toEqual([
			'2026-11-01',
			'2026-11-02',
			'2026-11-03',
		])
		expect(screen.getAllByTestId('active-users-row').map((r) => r.textContent)).toEqual([
			'2026-11-0112',
			'2026-11-0230',
			'2026-11-031234',
		])
		expect(screen.queryByTestId('active-users-compact')).not.toBeInTheDocument()
	})

	it('renders the compact rendering as the latest period headline and a sparkline', () => {
		render(ActiveUsersChart, { series, compact: true })

		expect(screen.getByTestId('active-users-headline').textContent?.trim()).toBe('1,234')
		expect(screen.getByTestId('active-users-compact')).toHaveTextContent('2026-11-03')
		const spark = screen.getByTestId('active-users-sparkline')
		expect(spark).toHaveAttribute('role', 'img')
		expect(spark).toHaveAttribute('aria-label', 'Active users sparkline, 3 periods')
		expect(screen.queryByTestId('active-users-chart')).not.toBeInTheDocument()
	})

	it('renders a single period without error', () => {
		render(ActiveUsersChart, { series: [{ period: '2026-11-01', count: 5 }] })

		expect(screen.getAllByTestId('active-users-row')).toHaveLength(1)
	})

	it('renders an empty series as an explicit empty state, full or compact, without error', () => {
		render(ActiveUsersChart, { series: [] })
		expect(screen.getByTestId('active-users-empty')).toBeInTheDocument()
		expect(screen.queryByTestId('active-users-chart')).not.toBeInTheDocument()
	})

	it('renders an empty compact series as the empty state, with no headline', () => {
		render(ActiveUsersChart, { series: [], compact: true })
		expect(screen.getByTestId('active-users-empty')).toBeInTheDocument()
		expect(screen.queryByTestId('active-users-headline')).not.toBeInTheDocument()
	})
})
