import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { initialize as initializePostgresAdapters } from 'consequent-postgres'
import initializeConsequent from 'consequent'
import pg, { Pool } from 'pg'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import buildApp from '../../src/lib/build-app.js'
import { createPgContactStore, ensureContactsSchema } from '../../src/lib/contact-store.js'
import { createReadinessCheck, IDENTITY_SEARCH_TABLE, READINESS_CHECK_TIMEOUT_MS, selectOneCheck, tableReadCheck } from '../../src/lib/readiness.js'
import { searchCriteria, type ConsequentApi } from '../../src/lib/consequent-types.js'
import type { FastifyInstance } from 'fastify'

// I-0051 against a real Postgres: tower's `POST /identities/resolve` stalled
// for about 20 s after a restart, past portcullis's 5 s `RESOLVE_TIMEOUT`
// (`portcullis/crates/authstar-middleware/src/identities.rs`), while tower's
// TCP probes called it ready. This spec holds a lock on the identity search
// table resolve reads, from a second connection, to make that stall happen on
// demand, and shows what the fix changes:
//
// - `GET /_ready` answers 503 naming `consequent` within its bound while the
//   table is locked, so the readiness probe keeps traffic off tower.
// - `src/server.ts`'s warm-up `find('identity')` creates the search table, and
//   runs consequent-postgres's DDL for it, before the port opens, rather than
//   on the first resolve.
//
// Wired as `src/server.ts` wires it: one pool, given to consequent-postgres with
// `initialize({ pool })`, behind both the `consequent` and `contacts` checks. It
// is a plain `Pool`, not `createPgPool`, so that its query timeout does not
// cut short the stall this spec reproduces.

const actorsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/actors')

// Portcullis's `RESOLVE_TIMEOUT`: a resolve still open after this has failed the login.
const PORTCULLIS_RESOLVE_TIMEOUT_MS = 5000

const sleep = (ms: number) => new Promise<'timed out'>((resolve) => setTimeout(() => resolve('timed out'), ms))

describe('readiness -- real Postgres (I-0051)', () => {
  let container: StartedPostgreSqlContainer
  let connectionString: string
  let app: FastifyInstance
  let consequent: ConsequentApi
  let pgAdapters: ReturnType<typeof initializePostgresAdapters>
  let pool: Pool
  let searchTableBeforeWarmUp: boolean
  let searchTableAfterWarmUp: boolean

  const searchTableExists = async (): Promise<boolean> => {
    const { rows } = await pool.query(`SELECT to_regclass('${IDENTITY_SEARCH_TABLE}') IS NOT NULL AS present`)
    return rows[0].present as boolean
  }

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16').start()
    connectionString = container.getConnectionUri()
    pool = new Pool({ connectionString })
    await ensureContactsSchema(pool)

    pgAdapters = initializePostgresAdapters({ pool })
    consequent = await initializeConsequent({
      actors: actorsPath,
      actorStore: pgAdapters.actor,
      eventStore: pgAdapters.event,
      searchAdapter: pgAdapters.search,
      logging: { level: 'none' },
    })

    // The warm-up `src/server.ts` runs before `app.listen`.
    searchTableBeforeWarmUp = await searchTableExists()
    await consequent.find('identity', searchCriteria({ identityHash: '' }))
    searchTableAfterWarmUp = await searchTableExists()

    app = await buildApp({
      consequent,
      contactStore: createPgContactStore(pool, 'integration-test-pepper'),
      readinessCheck: createReadinessCheck({
        consequent: tableReadCheck(pgAdapters.client, IDENTITY_SEARCH_TABLE),
        contacts: selectOneCheck(pool),
      }),
    })
  }, 90_000)

  afterAll(async () => {
    await app?.close()
    // End the one pool before stopping the container (TESTING.md);
    // consequent-postgres's close() leaves a pool it was given open.
    await pool?.end()
    await container?.stop()
  })

  it('the warm-up creates the identity search table before any resolve, so the first resolve runs no DDL', () => {
    expect(searchTableBeforeWarmUp).toBe(false)
    expect(searchTableAfterWarmUp).toBe(true)
  })

  it('answers 200 on /_ready with nothing locked', async () => {
    const response = await app.inject({ method: 'GET', url: '/_ready' })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok' })
  })

  it('reproduces I-0051: a locked identity search table stalls resolve past portcullis\'s 5 s, while /_ready answers 503 within its bound', async () => {
    const locker = new pg.Client({ connectionString })
    await locker.connect()
    let locked = false
    try {
      await locker.query('BEGIN')
      await locker.query(`LOCK TABLE ${IDENTITY_SEARCH_TABLE} IN ACCESS EXCLUSIVE MODE`)
      locked = true

      const resolving = app.inject({
        method: 'POST',
        url: '/identities/resolve',
        payload: { tenant: 'acme', idp: 'dex', identityHashes: ['hash-i-0051'], email: 'stalled@acme.test' },
      })

      // The stall: portcullis would have given up on this resolve.
      const raced = await Promise.race([resolving.then(() => 'answered' as const), sleep(PORTCULLIS_RESOLVE_TIMEOUT_MS)])
      expect(raced).toBe('timed out')

      // The fix: readiness fails, naming the check, within its bound.
      const started = Date.now()
      const notReady = await app.inject({ method: 'GET', url: '/_ready' })
      const elapsed = Date.now() - started
      expect(notReady.statusCode).toBe(503)
      expect(notReady.json()).toEqual({ status: 'unavailable', failed: ['consequent'] })
      expect(elapsed).toBeLessThan(READINESS_CHECK_TIMEOUT_MS + 500)

      await locker.query('ROLLBACK')
      locked = false

      const ready = await app.inject({ method: 'GET', url: '/_ready' })
      expect(ready.statusCode).toBe(200)

      const resolved = await resolving
      expect(resolved.statusCode).toBe(200)
      expect(resolved.json()).toMatchObject({ isNewAccount: true, redeemed: false })
    } finally {
      if (locked) await locker.query('ROLLBACK').catch(() => undefined)
      await locker.end()
    }
  }, 30_000)
})
