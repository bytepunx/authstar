import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import AnalyticsPage from '../../src/routes/(admin)/analytics/+page.svelte'

// The Analytics page (ADR 0059, story web/007, S-0012) renders both charts
// at full size from the load's data, its controls as a plain GET form, and
// "unavailable" on the one chart whose report chronicle did not answer.

const range = { from: '2026-10-29', to: '2026-11-27', granularity: 'week', application: 'loci' }

const authFunnel = {
	state: 'loaded',
	providers: [
		{ provider: 'google', succeeded: 40, failed: 3 },
		{ provider: 'github', succeeded: 22, failed: 5 },
	],
	failureReasons: [
		{ reason: 'idp_error', count: 5 },
		{ reason: 'denied', count: 3 },
	],
	signupConversion: { signups: 6, logins: 62 },
	redemptions: 2,
}

const activeUsers = {
	state: 'loaded',
	series: [
		{ period: '2026-11-01', count: 12 },
		{ period: '2026-11-08', count: 15 },
	],
}

function renderPage(data: Record<string, unknown>) {
	// The page reads only these fields of its PageData.
	return render(AnalyticsPage, { data: { range, authFunnel, activeUsers, ...data } as never })
}

describe('analytics +page.svelte', () => {
	it('renders the auth funnel and the full active-users chart from the reports', () => {
		renderPage({})

		expect(screen.getByTestId('auth-funnel-chart')).toBeInTheDocument()
		expect(screen.getByTestId('auth-funnel-provider-google')).toBeInTheDocument()
		expect(screen.getByTestId('auth-funnel-provider-github')).toBeInTheDocument()
		expect(screen.getByTestId('auth-funnel-reason-denied')).toBeInTheDocument()
		expect(screen.getByTestId('active-users-chart')).toBeInTheDocument()
		expect(screen.getAllByTestId('active-users-row')).toHaveLength(2)
		expect(screen.queryByTestId('active-users-compact')).not.toBeInTheDocument()
		expect(screen.queryByText(/unavailable/)).not.toBeInTheDocument()
	})

	it('puts the active-users chart under the #active-users anchor the Overview tile links to', () => {
		const { container } = renderPage({})

		const anchor = container.querySelector('#active-users')
		expect(anchor).not.toBeNull()
		expect(anchor!.querySelector('[data-testid="active-users-chart"]')).not.toBeNull()
	})

	it('renders the controls as a GET form holding the current range', () => {
		const { container } = renderPage({})

		const form = screen.getByTestId('analytics-controls') as HTMLFormElement
		expect(form.getAttribute('method')?.toUpperCase()).toBe('GET')
		expect((container.querySelector('input[name="from"]') as HTMLInputElement).value).toBe('2026-10-29')
		expect((container.querySelector('input[name="to"]') as HTMLInputElement).value).toBe('2026-11-27')
		expect((container.querySelector('input[name="application"]') as HTMLInputElement).value).toBe('loci')
		expect((container.querySelector('input[name="granularity"][value="week"]') as HTMLInputElement).checked).toBe(true)
		expect((container.querySelector('input[name="granularity"][value="day"]') as HTMLInputElement).checked).toBe(false)
	})

	it('shows only the auth funnel unavailable when its report failed', () => {
		renderPage({ authFunnel: { state: 'unavailable' } })

		expect(screen.getByTestId('auth-funnel-unavailable')).toBeInTheDocument()
		expect(screen.queryByTestId('auth-funnel-chart')).not.toBeInTheDocument()
		expect(screen.getByTestId('active-users-chart')).toBeInTheDocument()
	})

	it('shows only active users unavailable when its report failed', () => {
		renderPage({ activeUsers: { state: 'unavailable' } })

		expect(screen.getByTestId('active-users-unavailable')).toBeInTheDocument()
		expect(screen.queryByTestId('active-users-chart')).not.toBeInTheDocument()
		expect(screen.getByTestId('auth-funnel-chart')).toBeInTheDocument()
	})
})
