import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { dialWorkload } from '@bytepunx/signet-client'
import { initialize as initializePostgresAdapters } from 'consequent-postgres'
import initializeConsequent from 'consequent'
import amqplib from 'amqplib'
import pino from 'pino'
import buildApp from './lib/build-app.js'
import { bootConsequent } from './lib/boot-consequent.js'
import { createPgPool, resolvePgPoolMax } from './lib/pg-pool.js'
import { createStripeClientFactory } from './lib/stripe-client.js'
import { createSignetStripeConfigStore } from './lib/signet-stripe-config-store.js'
import { createRoleReferenceCache } from './lib/role-reference-cache.js'
import { startRoleReferenceConsumer } from './lib/role-reference-consumer.js'
import { createTowerReferenceClient, createRoleReferenceBackfill } from './lib/role-reference-backfill.js'
import { towerFetchFor } from './lib/tower-tls.js'
import { createAmqpEntitlementPublisher, ENTITLEMENT_EXCHANGE } from './lib/amqp-entitlement-publisher.js'
import { createConsequentSequenceProvider } from './lib/consequent-sequence-provider.js'
import { createSecretHasher } from './lib/hash.js'
import { requireBundleSecret } from './lib/bundle-secrets.js'
import { RESTART_EXIT_CODE, shutDownForRestart } from './lib/restart-on-bundle-change.js'
import { waitForRestartDialingPerStream } from './lib/signet-restart-client.js'

// ADR 0047's periodic safety-net re-run interval for the role-reference
// backfill (`role-reference-backfill.ts`'s `refreshAll`) -- re-checks every
// tenant already backfilled at least once, catching a missed RabbitMQ
// delivery. Not configurable via signet -- this is an operational tuning
// knob, not tenant-facing config, same posture as this codebase's other
// fixed intervals (none exist yet to compare against, but matches
// the restart wait's own fixed-constant debounce interval below).
const ROLE_REFERENCE_REFRESH_INTERVAL_MS = 5 * 60_000

// Production entrypoint. Follows the exact fetch-once/watch/restart-lock
// pattern tower's own `src/server.ts` establishes for this codebase (itself
// following `signet-clients/typescript/examples/echo/index.ts` and
// portcullis's live-validated Rust bootstrap): no config files, no static
// env-var configuration beyond the handful of bootstrap coordinates signet
// itself needs to be dialed at all, no hot-reload -- a bundle change
// triggers a process exit with RESTART_EXIT_CODE, and the restart supervisor
// (`restart-supervisor.ts`, the image's entrypoint) starts this file again
// into a fresh fetch.
//
// NOT LIVE-VALIDATED in this pass -- no `kluster up --profile authstar`
// cluster was exercised against this file (see TESTING.md and this
// project's final report for the explicit scope note). Every I/O
// dependency this file wires (signet, Postgres, RabbitMQ, Stripe) is
// exercised for real by this repo's own test tiers only indirectly,
// through the injectable interfaces (`StripeClientFactory`,
// `StripeConfigStore`, `EntitlementPublisher`, `RoleReferenceCache`) those
// tiers fake or (for Postgres/RabbitMQ, in `spec/integration/`) exercise
// against real, disposable infrastructure -- this file itself has no test
// coverage, consistent with how `TESTING.md` scopes tower's own entrypoint
// the same way.

const actorsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'actors')

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`missing required environment variable ${name}`)
  return value
}

function decodeBundleSecrets(bundle: Record<string, unknown> | undefined): Record<string, string> {
  const secrets = (bundle?.secrets as Record<string, string> | undefined) ?? {}
  const decoded: Record<string, string> = {}
  for (const [key, value] of Object.entries(secrets)) {
    decoded[key] = Buffer.from(value, 'base64').toString('utf8')
  }
  return decoded
}

async function main(): Promise<void> {
  const namespace = requireEnv('SIGNET_NAMESPACE')
  const service = process.env.SIGNET_SERVICE ?? 'keep'
  const address = requireEnv('SIGNET_ADDR')
  const trustDomain = requireEnv('SIGNET_TRUST_DOMAIN')
  const adminAddress = process.env.SIGNET_ADMIN_ADDR ?? address

  const controller = new AbortController()
  const onSignal = () => controller.abort(new Error('shutdown signal received'))
  process.once('SIGTERM', onSignal)
  process.once('SIGINT', onSignal)

  const workload = await dialWorkload({ address, trustDomain })

  let bundleResponse: { bundle?: Record<string, unknown>, configVersion: number }
  try {
    bundleResponse = await new Promise((resolve, reject) => {
      workload.client.getServiceBundle({ namespace, service }, (err, resp) => {
        if (err) reject(err)
        else resolve(resp)
      })
    })
  } finally {
    // The startup dial's SVID is not renewed, so nothing holds it past the
    // startup fetch: the restart wait below dials for each stream (S-0099).
    workload.close()
  }

  const bundle = bundleResponse.bundle ?? {}
  const secrets = decodeBundleSecrets(bundle)

  const dbConnectionString = (bundle.dbConnectionString as string | undefined) ?? secrets.dbConnectionString
  const rabbitmqUrl = (bundle.rabbitmqUrl as string | undefined) ?? secrets.rabbitmqUrl
  if (!dbConnectionString) throw new Error('signet bundle missing dbConnectionString')
  if (!rabbitmqUrl) throw new Error('signet bundle missing rabbitmqUrl')
  // ADR 0102: the salt used to hash usage-reporting-credential secrets
  // (`lib/hash.ts`) -- signet-sourced like keep's other secrets, since it
  // never leaves keep's own trust boundary (see that file's own comment for
  // why ADR 0079's rationale doesn't apply here).
  const credentialSalt = requireBundleSecret(bundle, secrets, 'credentialSalt')
  const secretHasher = createSecretHasher(credentialSalt)

  // I-0079: a dropped connection is logged at warn, not an unhandled 'error'
  // exit, and a dead one times out, as in tower and herald. consequent-postgres
  // 2.1.0 takes the one pool and leaves it open on close(): keep ends it below.
  // app.log does not exist yet here, so the pool logs through its own pino.
  const pgPoolLog = pino({ level: process.env.LOG_LEVEL ?? 'info' }).child({ component: 'pg-pool' })
  const pgPool = createPgPool(dbConnectionString, pgPoolLog, { max: resolvePgPoolMax(bundle) })

  // I-0079: consequent caches a store adapter that failed to initialize, so
  // a store's DDL timing out on the first request after a restart left keep
  // unable to handle that type. Boot creates every type's stores before the
  // port opens; each attempt builds fresh adapters on the one pool
  // (initialize opens no connection, so this is cheap) and a fresh
  // consequent (lib/boot-consequent.ts).
  // `consequent-postgres`'s own adapter types (`ActorStore`/`EventStore`/
  // `SearchAdapter`, concrete `string`-keyed) are structurally compatible
  // at runtime with `consequent`'s own looser `unknown`-keyed adapter
  // interfaces (confirmed by this repo's own integration test tier wiring
  // them together the same way, and by tower's own `src/server.ts` doing
  // the identical cast) but not nominally assignable under `--strict`.
  // Cast at this one boundary rather than loosening either package's own
  // types.
  const bootLog = pino({ level: process.env.LOG_LEVEL ?? 'info' }).child({ component: 'boot' })
  const consequent = await bootConsequent({
    build: async () => {
      const pgAdapters = initializePostgresAdapters({ pool: pgPool })
      return initializeConsequent({
        actors: actorsPath,
        actorStore: pgAdapters.actor as never,
        eventStore: pgAdapters.event as never,
        searchAdapter: pgAdapters.search as never,
        logging: { level: 'info' },
      })
    },
    log: bootLog,
  })

  const amqpConnection = await amqplib.connect(rabbitmqUrl)
  const amqpChannel = await amqpConnection.createChannel()
  // Same exchange, same topic/durable settings tower's own `src/server.ts`
  // asserts -- `assertExchange` is idempotent against matching options, so
  // whichever of keep/tower boots first creates it and the other's
  // assertion is a no-op confirmation, never a conflict.
  await amqpChannel.assertExchange(ENTITLEMENT_EXCHANGE, 'topic', { durable: true })

  const entitlements = createAmqpEntitlementPublisher(amqpChannel, ENTITLEMENT_EXCHANGE)
  // Durable, backed by the `entitlementSequence` consequent actor --
  // survives a restart (was in-memory-only, resetting to zero on every
  // one). See `consequent-sequence-provider.ts`'s own header comment.
  const sequences = createConsequentSequenceProvider(consequent)

  const stripeClients = createStripeClientFactory()
  // ADR 0103: keep's own workload SVID authenticates this GitOps dial
  // directly -- no admin bearer token, no `CreatePolicy` grant, since keep
  // only ever writes its own bundle. Same `trustDomain` already verified
  // above for the ordinary `dialWorkload` bundle fetch.
  const stripeConfig = await createSignetStripeConfigStore({ address: adminAddress, trustDomain, namespace, service, initialSecrets: secrets })

  // ADR 0047's role reference cache -- now real, not the always-empty
  // stub this used to boot with. Kept current two ways: a live RabbitMQ
  // consumer on tower's `application.*`/`roleDefinition.*` events (below),
  // and a per-tenant backfill against tower's own list endpoints
  // (`role-reference-backfill.ts`'s own header comment explains why this
  // is per-tenant-on-first-touch rather than one eager, whole-installation
  // sweep -- tower has no endpoint to enumerate every tenant).
  const towerBaseUrl = (bundle.towerBaseUrl as string | undefined) ?? secrets.towerBaseUrl
  if (!towerBaseUrl) throw new Error('signet bundle missing towerBaseUrl')
  // Every call to tower goes through this fetch: for an https:// base URL it
  // verifies tower's SVID against the SPIRE trust bundle and trust domain,
  // so keep needs no NODE_TLS_REJECT_UNAUTHORIZED=0 (ADR 0113, I-0001).
  const towerFetch = await towerFetchFor(towerBaseUrl)
  const roleCache = createRoleReferenceCache()
  const roleBackfill = createRoleReferenceBackfill(roleCache, createTowerReferenceClient(towerBaseUrl, towerFetch))

  const roleReferenceQueue = await amqpChannel.assertQueue('keep.role-reference', { durable: true })
  await amqpChannel.bindQueue(roleReferenceQueue.queue, ENTITLEMENT_EXCHANGE, 'application.#')
  await amqpChannel.bindQueue(roleReferenceQueue.queue, ENTITLEMENT_EXCHANGE, 'roleDefinition.#')
  await startRoleReferenceConsumer(amqpChannel, roleReferenceQueue.queue, roleCache)

  // ADR 0047's "periodically re-run as a safety net" -- `unref()` so this
  // timer never keeps the process alive on its own, cleared explicitly on
  // shutdown below regardless.
  const roleReferenceRefreshTimer = setInterval(() => {
    roleBackfill.refreshAll().catch((err) => {
      // eslint-disable-next-line no-console
      console.error('role reference cache periodic refresh failed', err)
    })
  }, ROLE_REFERENCE_REFRESH_INTERVAL_MS)
  roleReferenceRefreshTimer.unref()

  // ADR 0089's tenant-JWKS resolution: keep has no Host to resolve a
  // tenant from itself, so it looks up each tenant's own registered domain
  // against tower (the one service that actually owns the tenant actor)
  // the first time that tenant's slug is seen -- `perTenantJwksKeyProvider`
  // caches the result for the life of the process, so this is at most one
  // HTTP round trip per tenant, not per request.
  const resolveTenantDomain = async (tenantSlug: string): Promise<string | undefined> => {
    const response = await towerFetch(`${towerBaseUrl}/tenants/${tenantSlug}`)
    if (!response.ok) return undefined
    const state = (await response.json()) as { domain?: string }
    return state.domain
  }

  const app = await buildApp({
    consequent,
    stripeClients,
    stripeConfig,
    roleCache,
    roleBackfill,
    entitlements,
    sequences,
    resolveTenantDomain,
    secretHasher,
    logger: true,
  })

  const port = Number(process.env.PORT ?? 8080)
  await app.listen({ port, host: '0.0.0.0' })
  app.log.info(`keep listening on :${port} (signet config version ${bundleResponse.configVersion})`)

  // Race our own shutdown signal against signet's coordinated-restart wait
  // so a stuck restart wait (an anomaly portcullis's own live-cluster
  // testing found under real SPIFFE mTLS -- see tower's TESTING.md) can
  // never block an operator-issued SIGTERM.
  //
  // Both branches can resolve close together (e.g. a signet bundle-change
  // restart racing an external SIGTERM) -- closeOnce ensures app.close() is
  // only ever invoked once, since Fastify's close() isn't safe to re-enter
  // while a prior call is still in flight (confirmed live, in tower/herald: a
  // concurrent second call left the process hung after logging, never
  // reaching process.exit, until Kubernetes' liveness probe force-killed it).
  let closePromise: Promise<void> | undefined
  const closeOnce = (): Promise<void> => (closePromise ??= app.close())

  let exitCode = 0
  await Promise.race([
    waitForRestartDialingPerStream(() => dialWorkload({ address, trustDomain }), namespace, service, 30, 10_000, { signal: controller.signal })
      .then(async (lock) => {
        app.log.info('signet bundle changed -- acquired restart lock, shutting down for the restart supervisor to start keep again')
        // Bounded: signet never ends a half-closed lock stream (I-0039).
        await shutDownForRestart({ close: closeOnce, lock, log: app.log })
        exitCode = RESTART_EXIT_CODE
      })
      .catch((err) => {
        if (controller.signal.aborted) return // expected: our own shutdown aborted the wait
        app.log.error({ err }, 'waitForRestart failed')
      }),
    new Promise<void>((resolve) => controller.signal.addEventListener('abort', () => resolve())).then(async () => {
      app.log.info('shutdown signal received -- closing')
      await closeOnce()
    }),
  ])

  clearInterval(roleReferenceRefreshTimer)
  await amqpChannel.close()
  await amqpConnection.close()
  await pgPool.end()
  process.exit(exitCode)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
