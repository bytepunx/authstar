import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import {
  STRIPE_CALL_TIMEOUT_MS,
  STRIPE_MAX_NETWORK_RETRIES,
  createStripeClientFactory,
} from '../../src/lib/stripe-client.js'

// Behavior tier, I-0068: a Stripe API call keep makes gives up at its timeout
// rather than the SDK's default 80 s, and is not retried, so one call on the
// webhook path cannot outlast portcullis's 30 s client timeout. A local server
// that takes each request and never answers stands in for a hung Stripe.

let server: Server | undefined

afterEach(async () => {
  if (!server) return
  server.closeAllConnections()
  await new Promise<void>((resolve) => server!.close(() => resolve()))
  server = undefined
})

// Starts a server that counts the requests it takes and answers none.
async function unresponsiveStripe(): Promise<{ port: number; requests: () => number }> {
  let requests = 0
  server = createServer(() => {
    requests += 1
  })
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', () => resolve()))
  return { port: (server.address() as AddressInfo).port, requests: () => requests }
}

describe('stripe client', () => {
  it('gives each call 10 s and no network retries by default', () => {
    expect(STRIPE_CALL_TIMEOUT_MS).toBe(10_000)
    expect(STRIPE_MAX_NETWORK_RETRIES).toBe(0)
  })

  it('fails a call Stripe never answers at its timeout, without retrying it', async () => {
    const stripe = await unresponsiveStripe()
    const client = createStripeClientFactory({
      host: '127.0.0.1',
      port: stripe.port,
      protocol: 'http',
      timeout: 200,
    }).dial('sk_test_unresponsive')

    const started = Date.now()
    const err = await client.getSubscription('sub_hung').then(() => undefined, (e: unknown) => e)
    const elapsed = Date.now() - started

    expect(err).toBeInstanceOf(Error)
    expect((err as Error).message).toContain('timeout')
    expect(elapsed).toBeGreaterThanOrEqual(150)
    expect(elapsed).toBeLessThan(2_000)
    expect(stripe.requests()).toBe(1)
  })

  it('answers false from validateApiKey when Stripe never answers, at the same timeout', async () => {
    const stripe = await unresponsiveStripe()
    const client = createStripeClientFactory({
      host: '127.0.0.1',
      port: stripe.port,
      protocol: 'http',
      timeout: 200,
    }).dial('sk_test_unresponsive')

    const started = Date.now()
    await expect(client.validateApiKey('sk_test_probe')).resolves.toBe(false)
    expect(Date.now() - started).toBeLessThan(2_000)
    expect(stripe.requests()).toBe(1)
  })
})
