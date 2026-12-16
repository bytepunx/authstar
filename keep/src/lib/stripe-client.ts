// Abstraction over everything keep needs from Stripe, so behavior/e2e tests
// can fake it (per this pilot's brief: "no real Stripe credentials -- stub
// Stripe API calls behind an interface you can fake in tests"). Production
// wiring (`createStripeClient`) uses the real `stripe` SDK; tests construct
// a `FakeStripeClient` (spec/lib/fake-stripe-client.ts) satisfying the same
// interface instead.
//
// One `StripeClient` per tenant Stripe secret key -- `StripeClientFactory`
// is what build-app.ts actually decorates onto the fastify instance, since
// every tenant owns its own Stripe account (ADR 0046) and a single shared
// client would be wrong.

import Stripe from 'stripe'

export interface StripePrice {
  unitAmount: number
  currency: string
  interval: 'month' | 'year'
}

// One entry of a tenant's live price list (ADR-0110): what web's
// plan-mapping form offers as a choice.
export interface StripePriceListing {
  id: string
  productName: string
  // Smallest currency unit; null for a price with no fixed amount.
  unitAmount: number | null
  currency: string
  // Null for a one-off price.
  interval: 'day' | 'week' | 'month' | 'year' | null
}

export interface CheckoutSessionParams {
  stripePriceId: string
  stripeCustomerId?: string
  customerEmail?: string
  successUrl: string
  cancelUrl: string
  // Stripe has no concept of authstar's `scope` -- stashed in Checkout
  // Session metadata (carried onto the resulting Subscription/Customer
  // objects by Stripe automatically) so Story 002's webhook handling can
  // recover which scope a webhook event belongs to.
  metadata?: Record<string, string>
}

export interface CheckoutSession {
  id: string
  url: string
}

// ADR 0090: the Billing Portal session, not a Checkout Session -- Stripe's
// hosted, self-service surface for managing an existing subscription
// (payment method, invoices, cancellation), reached only once a Stripe
// Customer already exists (no implicit-creation fallback the way Checkout
// has via customerEmail).
export interface PortalSessionParams {
  stripeCustomerId: string
  returnUrl: string
}

export interface PortalSession {
  url: string
}

export interface StripeWebhookEvent {
  id: string
  type: string
  data: { object: Record<string, unknown> }
}

export interface StripeSubscriptionSummary {
  id: string
  customer: string
  status: string
  currentPeriodEnd: number
  stripePriceId: string
  metadata: Record<string, string>
}

// ADR 0107: what keep reads from a disputed charge -- its customer, which is
// how a dispute finds the scope and subscription it degrades. `customer` is
// null for a charge made with no Stripe customer.
export interface StripeChargeSummary {
  id: string
  customer: string | null
}

export interface StripeClient {
  getPrice(stripePriceId: string): Promise<StripePrice>
  /** Lists the account's active prices whose product is active, every page followed (ADR-0110). */
  listActivePrices(): Promise<StripePriceListing[]>
  createCheckoutSession(params: CheckoutSessionParams): Promise<CheckoutSession>
  // ADR 0090. No customerEmail/implicit-creation fallback like
  // createCheckoutSession has -- the route layer 404s if no Stripe
  // customer exists yet for the target scope.
  createPortalSession(params: PortalSessionParams): Promise<PortalSession>
  // `checkout.session.completed`'s own payload doesn't carry subscription
  // items/status without expansion -- webhook handling retrieves the full
  // subscription record itself rather than depending on webhook payload
  // expansion configuration (Story 002).
  getSubscription(stripeSubscriptionId: string): Promise<StripeSubscriptionSummary>
  /** Retrieves a charge's id and customer, for a dispute's scope (ADR 0107). */
  retrieveCharge(stripeChargeId: string): Promise<StripeChargeSummary>
  // Throws (synchronously-caught, always via a rejected promise from the
  // route's own try/catch -- not a consequent command handler) if the
  // signature doesn't match.
  verifyWebhookEvent(payload: string | Buffer, signature: string, webhookSecret: string): StripeWebhookEvent
  /** Checks a secret key with one cheap Stripe call (ADR 0054), answering whether Stripe accepted it, refused it, or could not be asked (I-0085); never throws. */
  validateApiKey(apiKey: string): Promise<ApiKeyCheck>
}

/** What Stripe said about a failed call: its error class name (`type`), its `code`, and its HTTP status, each absent when Stripe gave none. Never the message, which can quote part of the key. */
export interface StripeErrorFields {
  type?: string
  code?: string
  statusCode?: number
}

// I-0085: `validateApiKey` once answered false for every error, so a key
// Stripe refused and a call that never reached Stripe both became the
// PATCH's 400 with nothing logged. It now tells them apart:
// - valid: Stripe answered the probe.
// - rejected: Stripe refused the key, an authentication error (HTTP 401).
// - failed: the call failed any other way (timeout, connection, TLS, rate
//   limit, 5xx, or any other Stripe error), so the key was not checked.
/** The outcome of checking a Stripe secret key. */
export type ApiKeyCheck =
  | { outcome: 'valid' }
  | { outcome: 'rejected' | 'failed'; stripeError: StripeErrorFields }

/** Classifies an error from a key probe: Stripe's authentication error (HTTP 401) is a refused key, anything else a failed call. */
export function classifyApiKeyError(err: unknown): ApiKeyCheck {
  const e = (typeof err === 'object' && err !== null ? err : {}) as Record<string, unknown>
  const stripeError: StripeErrorFields = {}
  if (typeof e.type === 'string') stripeError.type = e.type
  if (typeof e.code === 'string') stripeError.code = e.code
  if (typeof e.statusCode === 'number') stripeError.statusCode = e.statusCode
  const rejected = stripeError.type === 'StripeAuthenticationError' || stripeError.statusCode === 401
  return { outcome: rejected ? 'rejected' : 'failed', stripeError }
}

// One real client per tenant Stripe secret key -- `dial(apiKey)` is cheap
// (the Stripe SDK does no network I/O on construction), so no caching is
// needed here; the route layer resolves the tenant's key (via stripe-config,
// out of scope for this slice -- see TESTING.md) and dials fresh each time.
export interface StripeClientFactory {
  dial(apiKey: string): StripeClient
}

// I-0068: the SDK's own default waits 80 s for a Stripe call, and retries a
// call that timed out twice more, so one call on the webhook path could
// outlast portcullis's 30 s client timeout by itself. Each call now gives up
// after `STRIPE_CALL_TIMEOUT_MS` and is not retried: a retry of a timed-out
// call would take its worst case to 20.5 s or more, past the webhook's
// whole-request deadline. Stripe redelivers a webhook keep answered 500, and
// a caller of the other routes sees the error and can try again.

/** How long one Stripe API call may run before it fails, in milliseconds. */
export const STRIPE_CALL_TIMEOUT_MS = 10_000

/** How many times the SDK retries a Stripe API call that failed on the network. */
export const STRIPE_MAX_NETWORK_RETRIES = 0

/** SDK options a client is built with: the timeout and retries, and in specs a local endpoint in place of Stripe's. */
export type StripeClientOptions = Pick<Stripe.StripeConfig, 'timeout' | 'maxNetworkRetries' | 'host' | 'port' | 'protocol'>

function sdkConfig(options: StripeClientOptions): Stripe.StripeConfig {
  // No explicit `apiVersion` -- lets the SDK use its own pinned default
  // rather than this codebase tracking Stripe's API version string
  // separately (it's optional on `Stripe.StripeConfig`, confirmed against
  // the installed SDK's own types).
  return { timeout: STRIPE_CALL_TIMEOUT_MS, maxNetworkRetries: STRIPE_MAX_NETWORK_RETRIES, ...options }
}

class RealStripeClient implements StripeClient {
  private readonly stripe: Stripe

  constructor(apiKey: string, private readonly options: StripeClientOptions) {
    this.stripe = new Stripe(apiKey, sdkConfig(options))
  }

  async getPrice(stripePriceId: string): Promise<StripePrice> {
    const price = await this.stripe.prices.retrieve(stripePriceId)
    return {
      unitAmount: price.unit_amount ?? 0,
      currency: price.currency,
      interval: (price.recurring?.interval as 'month' | 'year') ?? 'month',
    }
  }

  async listActivePrices(): Promise<StripePriceListing[]> {
    const listings: StripePriceListing[] = []
    // The SDK's list promise is async-iterable and fetches every page.
    for await (const price of this.stripe.prices.list({ active: true, expand: ['data.product'], limit: 100 })) {
      const product = price.product
      if (typeof product === 'string' || product.deleted || !product.active) continue
      listings.push({
        id: price.id,
        productName: product.name,
        unitAmount: price.unit_amount,
        currency: price.currency,
        interval: price.recurring?.interval ?? null,
      })
    }
    return listings
  }

  async createCheckoutSession(params: CheckoutSessionParams): Promise<CheckoutSession> {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: params.stripePriceId, quantity: 1 }],
      customer: params.stripeCustomerId,
      customer_email: params.stripeCustomerId ? undefined : params.customerEmail,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      subscription_data: params.metadata ? { metadata: params.metadata } : undefined,
      metadata: params.metadata,
    })
    return { id: session.id, url: session.url ?? '' }
  }

  async createPortalSession(params: PortalSessionParams): Promise<PortalSession> {
    const session = await this.stripe.billingPortal.sessions.create({
      customer: params.stripeCustomerId,
      return_url: params.returnUrl,
    })
    return { url: session.url }
  }

  async getSubscription(stripeSubscriptionId: string): Promise<StripeSubscriptionSummary> {
    const sub = await this.stripe.subscriptions.retrieve(stripeSubscriptionId)
    return {
      id: sub.id,
      customer: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
      status: sub.status,
      // `current_period_end` moved from the Subscription object to each
      // SubscriptionItem in Stripe's current API version (confirmed
      // against the installed SDK's own types, not assumed) -- read off
      // the first item, same place `stripePriceId` already comes from.
      currentPeriodEnd: sub.items.data[0]?.current_period_end ?? 0,
      stripePriceId: sub.items.data[0]?.price.id ?? '',
      metadata: sub.metadata,
    }
  }

  async retrieveCharge(stripeChargeId: string): Promise<StripeChargeSummary> {
    const charge = await this.stripe.charges.retrieve(stripeChargeId)
    const customer = charge.customer
    return {
      id: charge.id,
      customer: customer === null ? null : typeof customer === 'string' ? customer : customer.id,
    }
  }

  verifyWebhookEvent(payload: string | Buffer, signature: string, webhookSecret: string): StripeWebhookEvent {
    const event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret)
    return event as unknown as StripeWebhookEvent
  }

  async validateApiKey(apiKey: string): Promise<ApiKeyCheck> {
    try {
      const probe = new Stripe(apiKey, sdkConfig(this.options))
      await probe.balance.retrieve()
      return { outcome: 'valid' }
    } catch (err) {
      return classifyApiKeyError(err)
    }
  }
}

/** Builds a factory of real Stripe clients, each with `STRIPE_CALL_TIMEOUT_MS` and no network retries unless `options` says otherwise. */
export function createStripeClientFactory(options: StripeClientOptions = {}): StripeClientFactory {
  return { dial: (apiKey: string) => new RealStripeClient(apiKey, options) }
}
