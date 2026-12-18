import { expect, type Page } from '@playwright/test'

// Every e2e spec opens and connects through these helpers (I-0115).
// Steward renders on the client only (`ssr = false` in
// src/routes/+layout.ts), so the Connect form exists only once the client
// bundle has loaded and rendered, after the `load` event `page.goto`
// returns on. On a loaded host that render can be late; waiting for it
// here, with its own timeout and message, makes a failure say what it
// waited for instead of timing out inside the first `fill`.

/** The operator token the fake tower (tests/e2e/run-fake-backend.ts) accepts. */
export const VALID_TOKEN = 'e2e-operator-token'

/** The acting-as label the specs connect with. */
export const DEFAULT_ACTOR = 'playwright-test'

/** How long the Connect form may take to render on the client after `goto`. */
export const CONNECT_RENDER_TIMEOUT = 30_000

/** Opens /connect and waits for the client-rendered Connect form. */
export async function openConnect(page: Page) {
  await page.goto('/connect')
  await expect(
    page.getByRole('heading', { name: 'Connect' }),
    'the Connect page did not render on the client after goto (I-0115)',
  ).toBeVisible({ timeout: CONNECT_RENDER_TIMEOUT })
  await expect(
    page.getByLabel('Operator bearer token'),
    'the Connect form did not render on the client after goto (I-0115)',
  ).toBeVisible({ timeout: CONNECT_RENDER_TIMEOUT })
}

/** Connects with a token and acting-as label, and expects to land on Tenant Search. */
export async function connect(
  page: Page,
  { token = VALID_TOKEN, actor = DEFAULT_ACTOR }: { token?: string; actor?: string } = {},
) {
  await openConnect(page)
  await page.getByLabel('Operator bearer token').fill(token)
  await page.getByLabel('Acting as').fill(actor)
  await page.getByRole('button', { name: 'Connect' }).click()
  await expect(page).toHaveURL(/\/tenants$/)
}
