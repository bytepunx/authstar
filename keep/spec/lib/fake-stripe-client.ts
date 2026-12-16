import type {
  StripeClient,
  StripeClientFactory,
  StripePrice,
  StripePriceListing,
  CheckoutSessionParams,
  CheckoutSession,
  PortalSessionParams,
  PortalSession,
  StripeWebhookEvent,
  StripeSubscriptionSummary,
  StripeChargeSummary,
  ApiKeyCheck,
} from '../../src/lib/stripe-client.js'

// Fakes everything keep needs from Stripe (per this pilot's brief: no real
// Stripe credentials available -- stub Stripe behind an interface, fake it
// in tests). Signature verification is a simple sentinel check
// (`valid:<webhookSecret>`), not real HMAC -- proves keep's own dispatch
// logic (right event -> right actor commands -> right entitlement events),
// not Stripe's SDK internals (already Stripe's own responsibility to test).

// A price as the fake's list call sees it: the listing keep returns, plus
// whether the price and its product are active, so a test can seed the
// entries `listActivePrices` must leave out.
export interface FakePriceListing extends StripePriceListing {
  active: boolean
  productActive: boolean
}

export interface FakeStripeState {
  prices: Map<string, StripePrice>
  // Keyed by the tenant secret key the client was dialled with, as each
  // tenant's prices live on its own Stripe account (ADR 0046). A key with
  // no entry is refused by `listActivePrices`, as Stripe refuses an
  // unknown key.
  priceListings: Map<string, FakePriceListing[]>
  subscriptions: Map<string, StripeSubscriptionSummary>
  // Keys `validateApiKey` accepts. Any other key is refused, as Stripe
  // refuses it with an authentication error, unless it is in
  // `unreachableApiKeys`.
  validApiKeys: Set<string>
  // Keys whose check fails as a call that never reaches Stripe, a timeout
  // (I-0085): `validateApiKey` answers failed for them.
  unreachableApiKeys: Set<string>
  // Disputed charges, keyed by charge id: what `retrieveCharge` returns.
  charges: Map<string, StripeChargeSummary>
  checkoutSessions: CheckoutSessionParams[]
  portalSessions: PortalSessionParams[]
  // Stripe calls whose next call never settles, as a Stripe API call that
  // never answers (I-0068). Each name is taken out when its call hangs, so
  // the call after it, as a redelivery's, answers.
  hangs: Set<HangingStripeCall>
}

/** The Stripe calls on keep's webhook path a spec can make hang. */
export type HangingStripeCall = 'getSubscription' | 'retrieveCharge'

export function createFakeStripeState(): FakeStripeState {
  return {
    prices: new Map(),
    priceListings: new Map(),
    subscriptions: new Map(),
    validApiKeys: new Set(),
    unreachableApiKeys: new Set(),
    charges: new Map(),
    checkoutSessions: [],
    portalSessions: [],
    hangs: new Set(),
  }
}

class FakeStripeClient implements StripeClient {
  constructor(private readonly apiKey: string, private readonly state: FakeStripeState) {}

  // Whether this call is one the state says hangs, taking it out if so.
  private hangs(call: HangingStripeCall): boolean {
    return this.state.hangs.delete(call)
  }

  async getPrice(stripePriceId: string): Promise<StripePrice> {
    const price = this.state.prices.get(stripePriceId)
    if (!price) throw new Error(`no such price: ${stripePriceId}`)
    return price
  }

  async listActivePrices(): Promise<StripePriceListing[]> {
    const listings = this.state.priceListings.get(this.apiKey)
    if (!listings) throw new Error('invalid api key')
    return listings
      .filter((l) => l.active && l.productActive)
      .map(({ id, productName, unitAmount, currency, interval }) => ({ id, productName, unitAmount, currency, interval }))
  }

  async createCheckoutSession(params: CheckoutSessionParams): Promise<CheckoutSession> {
    this.state.checkoutSessions.push(params)
    const id = `cs_test_${this.state.checkoutSessions.length}`
    return { id, url: `https://checkout.stripe.test/${id}` }
  }

  async createPortalSession(params: PortalSessionParams): Promise<PortalSession> {
    this.state.portalSessions.push(params)
    const id = `bps_test_${this.state.portalSessions.length}`
    return { url: `https://billing.stripe.test/${id}` }
  }

  async getSubscription(stripeSubscriptionId: string): Promise<StripeSubscriptionSummary> {
    if (this.hangs('getSubscription')) return new Promise(() => {})
    const sub = this.state.subscriptions.get(stripeSubscriptionId)
    if (!sub) throw new Error(`no such subscription: ${stripeSubscriptionId}`)
    return sub
  }

  async retrieveCharge(stripeChargeId: string): Promise<StripeChargeSummary> {
    if (this.hangs('retrieveCharge')) return new Promise(() => {})
    const charge = this.state.charges.get(stripeChargeId)
    if (!charge) throw new Error(`no such charge: ${stripeChargeId}`)
    return charge
  }

  verifyWebhookEvent(payload: string | Buffer, signature: string, webhookSecret: string): StripeWebhookEvent {
    if (signature !== `valid:${webhookSecret}`) {
      throw new Error('invalid signature')
    }
    const text = typeof payload === 'string' ? payload : payload.toString('utf8')
    return JSON.parse(text) as StripeWebhookEvent
  }

  async validateApiKey(apiKey: string): Promise<ApiKeyCheck> {
    if (this.state.unreachableApiKeys.has(apiKey)) {
      return { outcome: 'failed', stripeError: { type: 'StripeConnectionError' } }
    }
    if (this.state.validApiKeys.has(apiKey)) return { outcome: 'valid' }
    return { outcome: 'rejected', stripeError: { type: 'StripeAuthenticationError', statusCode: 401 } }
  }
}

export function createFakeStripeClientFactory(state: FakeStripeState): StripeClientFactory {
  return { dial: (apiKey: string) => new FakeStripeClient(apiKey, state) }
}
