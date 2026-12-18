import { expect, test } from '@playwright/test'
import { CONNECT_RENDER_TIMEOUT, VALID_TOKEN, connect } from './connect'

// I-0115's reproduction. On a loaded host steward's Connect form renders
// late: steward renders on the client only (`ssr = false`), so the form
// exists only once the client bundle has loaded and run, and `page.goto`
// returns on the `load` event before that. A spec that filled the form
// straight after `goto` raced the render and, in one close-out, ran out its
// test timeout in the first `fill`.
//
// This spec makes the render late on demand, without loading the shared
// host: it holds every request for the client bundle (`/_app/immutable/**`)
// for DELAY_MS before letting it through. `goto` may wait out the delay on
// the chunks the page preloads, but the client imports more chunks after
// `load` (its route nodes among them), and each wave is held again, so the
// form still renders well after `goto` returns, as on a loaded host.

const DELAY_MS = 3_000

test.describe('Connect under a late client render (I-0115)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/_app/immutable/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
      await route.continue()
    })
  })

  test('a fill straight after goto finds no Connect form yet', async ({ page }) => {
    await page.goto('/connect')
    await expect(
      page.getByLabel('Operator bearer token').fill(VALID_TOKEN, { timeout: 500 }),
    ).rejects.toThrow(/Timeout 500ms exceeded/)
  })

  test('connect waits for the render and lands on Tenant Search', async ({ page }) => {
    // The fix itself: the test's budget holds the whole render wait, with
    // room for the test's own steps. Under Playwright's 30 s default it did
    // not, and the late render ran the test out.
    expect(test.info().timeout).toBeGreaterThan(CONNECT_RENDER_TIMEOUT)
    await connect(page)
    await expect(page).toHaveURL(/\/tenants$/)
  })
})
