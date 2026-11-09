import { expect, test } from '@playwright/test'
import { FAKE_CHECKOUT_URL } from '../spec/fixtures/fake-tower-server'
import { authenticateAs } from './fixtures/auth'

// ADR-0065: Stripe Checkout returns the user to these two pages on the host
// they started from. Both are static confirmations, rendered by the real
// built app. Portcullis's auth gate stands in front of all three upgrade
// paths in production (ADR-0066); web's own guard answers 401 for the list.

test('the success page says the payment went through and the user can return to the application', async ({ page }) => {
	const response = await page.goto('/_authstar/upgrade/success')
	expect(response?.status()).toBe(200)
	await expect(page.getByRole('heading', { name: 'Thank you, your payment went through' })).toBeVisible()
	await expect(page.getByText('You can close this tab and return to the application.')).toBeVisible()
})

test('the cancelled page says nothing was charged and offers the plans again', async ({ page }) => {
	const response = await page.goto('/_authstar/upgrade/cancelled')
	expect(response?.status()).toBe(200)
	await expect(page.getByRole('heading', { name: 'Checkout cancelled' })).toBeVisible()
	await expect(page.getByText('You were not charged, and your plan has not changed.')).toBeVisible()
	await expect(page.getByRole('link', { name: 'choose a plan again' })).toHaveAttribute('href', '/_authstar/upgrade')
})

// The fake backend plays keep too (playwright.config.ts sets KEEP_BASE_URL):
// one active plan, Pro, at 1000 usd a month, and a checkout session whose
// URL is on checkout.stripe.com. The browser never leaves the machine: the
// form's POST is fetched without following its redirect, and its 303 is
// checked, then answered locally. page.route alone would not do this, since
// Playwright does not route a redirect's follow-up request.
test('a signed-in account sees the active plan with its price', async ({ page, context, request }) => {
	await authenticateAs(context, request, 'acme', { permissions: [] })

	const response = await page.goto('/_authstar/upgrade')
	expect(response?.status()).toBe(200)
	await expect(page.getByRole('heading', { name: 'Choose a plan' })).toBeVisible()
	const plan = page.getByTestId('upgrade-plan-pm_pro')
	await expect(plan).toContainText('Pro')
	await expect(plan).toContainText('$10.00 per month')
})

test('choosing a plan sends the browser to Stripe Checkout', async ({ page, context, request }) => {
	await authenticateAs(context, request, 'acme', { permissions: [] })
	await context.route('https://checkout.stripe.com/**', (route) => route.abort())
	let answer: { status: number; location?: string } | undefined
	await page.route('**/_authstar/upgrade', async (route) => {
		if (route.request().method() !== 'POST') return route.continue()
		const response = await route.fetch({ maxRedirects: 0 })
		answer = { status: response.status(), location: response.headers()['location'] }
		await route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Fake Stripe Checkout</h1>' })
	})

	await page.goto('/_authstar/upgrade')
	await page.getByRole('button', { name: 'Choose Pro' }).click()

	await expect(page.getByRole('heading', { name: 'Fake Stripe Checkout' })).toBeVisible()
	expect(answer).toEqual({ status: 303, location: FAKE_CHECKOUT_URL })
})

test('the plan list is refused without a session', async ({ page }) => {
	const response = await page.goto('/_authstar/upgrade')
	expect(response?.status()).toBe(401)
})
