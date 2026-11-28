import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { initialize as initializePostgresAdapters } from 'consequent-postgres'
import initializeConsequent from 'consequent'
import pg from 'pg'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import type { FastifyInstance } from 'fastify'
import buildApp from '../../src/lib/build-app.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'
import { createFakeStripeClientFactory, createFakeStripeState, type FakeStripeState } from '../lib/fake-stripe-client.js'
import { createInMemoryStripeConfigStore } from '../../src/lib/stripe-config.js'
import { createRoleReferenceCache } from '../../src/lib/role-reference-cache.js'
import { createInMemoryEntitlementPublisher } from '../../src/lib/entitlement-publisher.js'
import { createConsequentSequenceProvider } from '../../src/lib/consequent-sequence-provider.js'
import { createInternalJwtFixture, bearer } from '../lib/internal-jwt.js'
import { createSecretHasher } from '../../src/lib/hash.js'

// Integration tier, I-0056: golden-path step 4c sets keep's Stripe key, keep
// restarts under signet's restart lock, and the next checkout.session.completed
// through portcullis never got an answer. This spec runs that sequence against
// real Postgres: one keep process makes a plan mapping, takes a checkout and
// its cancellation, and closes; a fresh process on the same database, as the
// restart makes, serves the upgrade page's reads and a checkout session, then
// takes the next checkout for the same account. That webhook must answer 200
// within 5 s.
//
// It passes on the code it was written against (S-0061, T-0263): the first
// find() of each type in the fresh process, which runs that type's search
// adapter DDL, took under 40 ms, and no call waited on a lock. So the stall
// is not reproduced here; the spec pins the scenario. On a timeout it reports
// what the database sessions were doing.

const actorsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/actors')

const ACCOUNT = 'acct_golden'
const CUSTOMER = 'cus_golden'
const SCOPE = JSON.stringify({ account: ACCOUNT })

interface Keep {
  app: FastifyInstance
  manage: { authorization: string }
  close: () => Promise<void>
}

// One keep process: its own consequent-postgres pool and consequent instance,
// as keep's server builds them, with a durable sequence provider.
async function startKeep(connectionString: string, stripeState: FakeStripeState): Promise<Keep> {
  const pgAdapters = initializePostgresAdapters({ connectionString })
  const consequent = await initializeConsequent({
    actors: actorsPath,
    actorStore: pgAdapters.actor,
    eventStore: pgAdapters.event,
    searchAdapter: pgAdapters.search,
    logging: { level: 'none' },
  }) as unknown as ConsequentApi
  const stripeConfig = createInMemoryStripeConfigStore()
  await stripeConfig.set('acme', { secretKey: 'sk_test_acme', webhookSecret: 'whsec_acme' })
  const jwt = await createInternalJwtFixture()
  const app = await buildApp({
    consequent,
    stripeClients: createFakeStripeClientFactory(stripeState),
    stripeConfig,
    roleCache: createRoleReferenceCache({ acme: { 'demo-app': ['member', 'admin'] } }),
    entitlements: createInMemoryEntitlementPublisher(),
    sequences: createConsequentSequenceProvider(consequent),
    authstarGetKey: jwt.getKey,
    secretHasher: createSecretHasher('test-credential-salt'),
  })
  return {
    app,
    manage: bearer(await jwt.signToken({ permissions: ['billing:manage'] })),
    close: async () => {
      await app.close()
      await pgAdapters.close()
    },
  }
}

// Stripe-shaped event ids (evt_ and 24 characters), as the golden path sends.
function eventId(kind: string, n: number): string {
  return `evt_${kind.repeat(23)}${n}`
}

function checkoutCompleted(n: number, stripeState: FakeStripeState): string {
  stripeState.subscriptions.set(`sub_${n}`, {
    id: `sub_${n}`,
    customer: CUSTOMER,
    status: 'active',
    currentPeriodEnd: 1_700_000_000,
    stripePriceId: 'price_basic',
    metadata: { scope: SCOPE },
  })
  return JSON.stringify({
    id: eventId('c', n),
    type: 'checkout.session.completed',
    data: { object: { id: `cs_${n}`, customer: CUSTOMER, subscription: `sub_${n}`, metadata: { scope: SCOPE } } },
  })
}

function subscriptionDeleted(n: number): string {
  return JSON.stringify({
    id: eventId('d', n),
    type: 'customer.subscription.deleted',
    data: { object: { id: `sub_${n}`, customer: CUSTOMER, status: 'canceled', items: { data: [{ price: { id: 'price_basic' }, current_period_end: 1_700_000_000 }] } } },
  })
}

async function postWebhook(app: FastifyInstance, payload: string) {
  return app.inject({
    method: 'POST',
    url: '/_authstar/webhooks/stripe',
    headers: { 'x-authstar-tenant-slug': 'acme', 'stripe-signature': 'valid:whsec_acme', 'content-type': 'application/json' },
    payload,
  })
}

describe('a checkout webhook after keep restarts on an existing database (I-0056) -- real Postgres', () => {
  let container: StartedPostgreSqlContainer
  let monitor: pg.Client
  const stripeState = createFakeStripeState()

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16').start()
    monitor = new pg.Client({ connectionString: container.getConnectionUri() })
    await monitor.connect()
    stripeState.prices.set('price_basic', { unitAmount: 1200, currency: 'usd', interval: 'month' })
  }, 60_000)

  afterAll(async () => {
    await monitor.end()
    await container.stop()
  })

  // What every other session of the database is doing, for a timeout's message.
  async function sessions(): Promise<string> {
    const activity = await monitor.query(`SELECT state, wait_event_type, wait_event, left(query, 120) AS query
      FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()`)
    const waiting = await monitor.query('SELECT locktype, relation::regclass AS relation, mode FROM pg_locks WHERE NOT granted')
    return JSON.stringify({ activity: activity.rows, waiting: waiting.rows })
  }

  it('answers the first checkout.session.completed after a fresh start within 5 s', async () => {
    const before = await startKeep(container.getConnectionUri(), stripeState)
    const mapping = await before.app.inject({
      method: 'POST',
      url: '/tenants/acme/plan-mappings',
      headers: before.manage,
      payload: { stripePriceId: 'price_basic', name: 'Basic', roles: [{ application: 'demo-app', role: 'member' }] },
    })
    expect(mapping.statusCode).toBe(201)
    expect((await postWebhook(before.app, checkoutCompleted(1, stripeState))).statusCode).toBe(200)
    expect((await postWebhook(before.app, subscriptionDeleted(1))).statusCode).toBe(200)
    await before.close()

    const after = await startKeep(container.getConnectionUri(), stripeState)
    const plans = await after.app.inject({ method: 'GET', url: '/tenants/acme/plan-mappings?status=active', headers: after.manage })
    expect(plans.statusCode).toBe(200)
    const session = await after.app.inject({
      method: 'POST',
      url: '/tenants/acme/checkout-sessions',
      headers: after.manage,
      payload: { planMappingId: mapping.json().id, scope: { account: ACCOUNT }, successUrl: 'https://acme.test/s', cancelUrl: 'https://acme.test/c' },
    })
    expect(session.statusCode).toBe(201)

    const started = Date.now()
    const second = await Promise.race([
      postWebhook(after.app, checkoutCompleted(2, stripeState)),
      new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 5_000)),
    ])
    const elapsed = Date.now() - started
    expect(second, `no answer within 5 s; database sessions: ${second ? '' : await sessions()}`).toBeDefined()
    expect(second!.statusCode).toBe(200)
    expect(elapsed).toBeLessThan(5_000)
    await after.close()
  }, 30_000)
})
