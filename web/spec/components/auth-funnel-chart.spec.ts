import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import AuthFunnelChart from '../../src/lib/components/AuthFunnelChart.svelte'

// ADR-0059 / story web/007: logins by provider as grouped bars, failures by
// reason, and redemptions as a count, never a rate.

const providers = [
	{ provider: 'google', succeeded: 40, failed: 2 },
	{ provider: 'github', succeeded: 7, failed: 3 },
]
const failureReasons = [
	{ reason: 'denied', count: 4 },
	{ reason: 'idp-error', count: 1 },
]

describe('AuthFunnelChart.svelte', () => {
	it("renders every provider's attempts, succeeded, and failed bars", () => {
		render(AuthFunnelChart, { providers, failureReasons })

		for (const p of providers) {
			const group = screen.getByTestId(`auth-funnel-provider-${p.provider}`)
			expect(group.querySelectorAll('rect')).toHaveLength(3)
			const titles = [...group.querySelectorAll('rect > title')].map((t) => t.textContent)
			expect(titles).toEqual([
				`Attempts: ${p.succeeded + p.failed}`,
				`Succeeded: ${p.succeeded}`,
				`Failed: ${p.failed}`,
			])
		}
		expect(screen.getAllByTestId('auth-funnel-provider-row').map((r) => r.textContent)).toEqual([
			'google42402',
			'github1073',
		])
		const svg = screen.getByTestId('auth-funnel-chart').querySelector('svg[role="img"]')!
		expect(svg.querySelector('title')?.textContent).toBe('Login attempts, successes, and failures by provider')
	})

	it('renders the failure breakdown by reason', () => {
		render(AuthFunnelChart, { providers, failureReasons })

		expect(screen.getByTestId('auth-funnel-reason-denied')).toHaveTextContent('denied')
		expect(screen.getByTestId('auth-funnel-reason-denied')).toHaveTextContent('4')
		expect(screen.getByTestId('auth-funnel-reason-idp-error')).toHaveTextContent('1')
	})

	it('shows signup conversion as its two counts and redemptions as a count, never a rate', () => {
		render(AuthFunnelChart, {
			providers,
			failureReasons,
			signupConversion: { signups: 3, logins: 47 },
			redemptions: 5,
		})

		expect(screen.getByTestId('auth-funnel-signup-conversion')).toHaveTextContent('3 / 47')
		const redemptions = screen.getByTestId('auth-funnel-redemptions')
		expect(redemptions).toHaveTextContent('5')
		expect(redemptions.textContent).not.toMatch(/%|rate/i)
	})

	it('renders no logins and no failures as explicit empty states', () => {
		render(AuthFunnelChart, { providers: [], failureReasons: [] })

		expect(screen.getByTestId('auth-funnel-empty')).toBeInTheDocument()
		expect(screen.getByTestId('auth-funnel-no-failures')).toBeInTheDocument()
		expect(screen.queryByTestId('auth-funnel-redemptions')).not.toBeInTheDocument()
	})
})
