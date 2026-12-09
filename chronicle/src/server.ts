import pino, { type Logger } from 'pino'
import { dialWorkload } from '@bytepunx/signet-client'
import buildApp from './lib/build-app.js'
import buildConsumer from './consumer/build-consumer.js'
import RealClickHouseClient from './lib/clickhouse-client.js'
import { loadEnvConfig, type ChronicleConfig } from './lib/config.js'
import { restartForBundleChange } from './lib/restart-on-bundle-change.js'
import { decodeBundleSecrets, resolveConfigFromBundle } from './lib/signet-bundle-config.js'
import { waitForRestartDialingPerStream, type SignetDial } from './lib/signet-restart-client.js'
import { towerFetchFor } from './lib/tower-tls.js'

// Production entrypoint. ADR 0102 / Story 003: unlike keep/herald/tower
// (which require signet unconditionally), chronicle is one of the four
// services -- alongside lookout, steward, web -- permitted to run in
// Env-Only Mode. Presence of `SIGNET_ADDR` alone gates which of the two
// modes this boots into (`loadConfig` below); the two modes otherwise
// converge on the exact same `ChronicleConfig` shape everything past this
// point already consumed before this story.
//
// The signet dial/bundle-fetch/restart-lock sequence itself follows the
// same `dialWorkload`/`getServiceBundle`/restart-wait pattern established
// by keep's and herald's own `src/server.ts` (see those files' header
// comments for the fuller rationale) -- only reached when
// Signet-Configured Mode applies. This file has no test coverage of its
// own, consistent with how TESTING.md scopes every other authstar
// service's entrypoint the same way; the fail-loud bundle resolution logic
// it delegates to (`signet-bundle-config.ts`) is unit-tested directly, and
// the Env-Only path it delegates to (`config.ts`'s `loadEnvConfig`) already
// was.

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`missing required environment variable ${name}`)
  return value
}

interface SignetHandle {
  /** Dials signet afresh, with a current SVID, for each restart-wait stream (S-0099). */
  dial: SignetDial
  namespace: string
  service: string
  configVersion: number
}

interface LoadedConfig {
  config: ChronicleConfig
  signet?: SignetHandle
}

async function loadConfig(logger: Logger): Promise<LoadedConfig> {
  const signetAddr = process.env.SIGNET_ADDR
  if (!signetAddr) {
    return { config: loadEnvConfig() }
  }

  const namespace = requireEnv('SIGNET_NAMESPACE')
  const service = process.env.SIGNET_SERVICE ?? 'chronicle'
  const trustDomain = requireEnv('SIGNET_TRUST_DOMAIN')
  // Captured for parity with keep/herald/tower's standard bootstrap
  // surface (Story 003's acceptance criteria names it explicitly), though
  // chronicle has no admin-scoped signet client of its own to hand it to --
  // unlike keep/herald, chronicle needs no `SIGNET_ADMIN_TOKEN`-gated
  // GitOpsService access, only its own service bundle.
  void (process.env.SIGNET_ADMIN_ADDR ?? signetAddr)

  const workload = await dialWorkload({ address: signetAddr, trustDomain })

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
    // startup fetch: the restart wait dials for each stream (S-0099).
    workload.close()
  }

  const bundle = bundleResponse.bundle ?? {}
  const secrets = decodeBundleSecrets(bundle)
  const config = resolveConfigFromBundle(bundle, secrets)

  return {
    config,
    signet: {
      dial: () => dialWorkload({ address: signetAddr, trustDomain }),
      namespace,
      service,
      configVersion: bundleResponse.configVersion,
    },
  }
}

async function main(): Promise<void> {
  const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' })

  const { config, signet } = await loadConfig(logger)

  const clickhouse = new RealClickHouseClient({
    url: config.clickhouse.url,
    username: config.clickhouse.username,
    password: config.clickhouse.password,
    database: config.clickhouse.database,
    queryTimeoutMs: config.reporting.queryTimeoutMs,
  })
  // Read once at table-creation/migration time to build the `TTL` clause
  // (Story 001) -- not a live-reloaded value.
  await clickhouse.ensureSchema(config.retentionMonths)

  const consumer = await buildConsumer({
    url: config.rabbitmq.url,
    clickhouse,
    logger,
  })

  // Resolves a tenant's registered domain against tower the first time that
  // tenant's slug is seen; perTenantJwksKeyProvider caches the result for
  // the life of the process, so this is at most one round trip per tenant,
  // not per request. Same lookup as keep's and herald's server.ts. Over an
  // https towerBaseUrl, towerFetch verifies tower's SVID against the SPIRE
  // trust bundle (ADR 0113); an http one gets plain fetch.
  const towerFetch = await towerFetchFor(config.towerBaseUrl)
  const resolveTenantDomain = async (tenantSlug: string): Promise<string | undefined> => {
    const response = await towerFetch(`${config.towerBaseUrl}/tenants/${encodeURIComponent(tenantSlug)}`)
    if (!response.ok) return undefined
    const state = (await response.json()) as { domain?: string }
    return state.domain
  }

  const app = await buildApp({ clickhouse, config, resolveTenantDomain, logger: true })
  const port = Number.parseInt(process.env.PORT ?? '3000', 10)
  await app.listen({ port, host: '0.0.0.0' })
  // "listening on": the golden path's restart wait (`relisten_logged`,
  // integration/scripts/lib.sh) reads this line after the restart-lock line
  // as the end of an in-container restart (ADR-0121).
  logger.info({ port, signetConfigured: Boolean(signet) }, `chronicle listening on :${port}`)

  // Closes everything but the signet connection, once: a bundle-change
  // restart can race an operator-issued SIGTERM.
  let closing: Promise<void> | undefined
  const closeOnce = (): Promise<void> => {
    closing ??= (async () => {
      await app.close()
      await consumer.close()
      await clickhouse.close()
    })()
    return closing
  }

  let restarting = false
  const shutdown = async (signal: string): Promise<void> => {
    if (restarting) return
    logger.info({ signal }, 'chronicle shutting down')
    await closeOnce()
    process.exit(0)
  }
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))

  // Signet-Configured Mode only: same coordinated-restart-on-bundle-change
  // posture keep/herald/tower use. A bundle change closes the server,
  // releases the restart lock within its bound (I-0039), and exits with
  // RESTART_EXIT_CODE, so the restart supervisor (`restart-supervisor.ts`,
  // the image's entrypoint) starts this file again in the same container
  // (I-0062, ADR-0121). A SIGTERM that lands during it is left to the
  // supervisor, which has already passed it on and exits once this does.
  if (signet) {
    waitForRestartDialingPerStream(signet.dial, signet.namespace, signet.service, 30, 10_000)
      .then(async (lock) => {
        restarting = true
        logger.info('signet bundle changed -- acquired restart lock, shutting down for the restart supervisor to start chronicle again')
        await restartForBundleChange({
          close: closeOnce,
          lock,
          log: logger,
          closeSignet: () => lock.close(),
          exit: (code) => process.exit(code),
        })
      })
      .catch((err) => {
        logger.error({ err }, 'waitForRestart failed')
      })
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
