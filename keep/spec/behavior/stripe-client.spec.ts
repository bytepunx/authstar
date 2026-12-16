import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import {
  STRIPE_CALL_TIMEOUT_MS,
  STRIPE_MAX_NETWORK_RETRIES,
  classifyApiKeyError,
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

// Starts a server that answers every request 401 with the body Stripe sends
// for a key it does not know.
async function refusingStripe(): Promise<{ port: number }> {
  server = createServer((_req, res) => {
    res.writeHead(401, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: { type: 'invalid_request_error', message: 'Invalid API Key provided: sk_test_****obe' } }))
  })
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', () => resolve()))
  return { port: (server.address() as AddressInfo).port }
}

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

  // I-0085: a call that never reached Stripe was once a refused key.
  it('answers failed from validateApiKey when Stripe never answers, at the same timeout', async () => {
    const stripe = await unresponsiveStripe()
    const client = createStripeClientFactory({
      host: '127.0.0.1',
      port: stripe.port,
      protocol: 'http',
      timeout: 200,
    }).dial('sk_test_unresponsive')

    const started = Date.now()
    const check = await client.validateApiKey('sk_test_probe')
    expect(Date.now() - started).toBeLessThan(2_000)
    expect(stripe.requests()).toBe(1)
    expect(check.outcome).toBe('failed')
    expect(check.outcome !== 'valid' && check.stripeError.type).toBe('StripeConnectionError')
    expect(check.outcome !== 'valid' && check.stripeError.statusCode).toBeUndefined()
  })

  it('answers rejected from validateApiKey when Stripe refuses the key with a 401', async () => {
    const stripe = await refusingStripe()
    const client = createStripeClientFactory({ host: '127.0.0.1', port: stripe.port, protocol: 'http', timeout: 2_000 })
      .dial('sk_test_refused')

    await expect(client.validateApiKey('sk_test_refused')).resolves.toEqual({
      outcome: 'rejected',
      stripeError: { type: 'StripeAuthenticationError', statusCode: 401 },
    })
  })

  describe('classifyApiKeyError', () => {
    it('reads a 401 as a refused key, by status alone too', () => {
      expect(classifyApiKeyError({ type: 'StripeAuthenticationError', statusCode: 401 }).outcome).toBe('rejected')
      expect(classifyApiKeyError({ type: 'StripeError', statusCode: 401 }).outcome).toBe('rejected')
    })

    it.each([
      ['a rate limit', { type: 'StripeRateLimitError', code: 'rate_limit', statusCode: 429 }],
      ['a Stripe 5xx', { type: 'StripeAPIError', statusCode: 500 }],
      ['an invalid request', { type: 'StripeInvalidRequestError', code: 'parameter_unknown', statusCode: 400 }],
      ['a permission error', { type: 'StripePermissionError', statusCode: 403 }],
      ['a connection error', { type: 'StripeConnectionError' }],
    ])('reads %s as a failed call, carrying its fields', (_label, err) => {
      expect(classifyApiKeyError(err)).toEqual({ outcome: 'failed', stripeError: err })
    })

    it('carries no message, and reads a non-Stripe error as failed with no fields', () => {
      expect(classifyApiKeyError({ type: 'StripeAuthenticationError', statusCode: 401, message: 'Invalid API Key provided: sk_test_****abcd' }))
        .toEqual({ outcome: 'rejected', stripeError: { type: 'StripeAuthenticationError', statusCode: 401 } })
      expect(classifyApiKeyError(new Error('boom'))).toEqual({ outcome: 'failed', stripeError: {} })
      expect(classifyApiKeyError('boom')).toEqual({ outcome: 'failed', stripeError: {} })
    })
  })
})
