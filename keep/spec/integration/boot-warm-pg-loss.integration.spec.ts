import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pg from 'pg'
import { initialize as initializePostgresAdapters } from 'consequent-postgres'
import initializeConsequent from 'consequent'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createPgPool, type PgPoolLogger } from '../../src/lib/pg-pool.js'
import { bootConsequent, warmStores, BOOT_ATTEMPTS, StoreUnavailableError, type BootLogger } from '../../src/lib/boot-consequent.js'
import { searchCriteria, type ConsequentApi } from '../../src/lib/consequent-types.js'

// I-0079 against a real Postgres. After keep's signet restart (golden-path
// step 4c), its first plan-mapping request ran the `planMapping` stores' DDL,
// which failed on `createPgPool`'s 4 s query bound. consequent caches the
// failed store adapter and answers no instance, so every later
// `POST /tenants/{tenantSlug}/plan-mappings` threw reading 'actor' of null.
//
// The failure is made deterministic with an event trigger in the test's own
// database: on the DDL that creates one `planMapping` store, the backend ends
// its own connection with `pg_terminate_backend`, as a dropped or dead
// connection would. `pg_sleep` after it is interrupted by the termination at
// once, so the DDL never runs and no timing is involved. Dropping the trigger
// stands for Postgres coming back; it is dropped with IF EXISTS, so a boot
// that takes a third attempt drops nothing twice.
//
// `build` below is `src/server.ts`'s factory: fresh consequent-postgres
// adapters on the one `createPgPool` pool, and a fresh consequent, per
// attempt.

const actorsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/actors')

const TRIGGER = 'drop_connection_on_plan_mapping_store'

/** An event trigger that drops the connection running a DDL command of `tag` whose text matches `pattern`. */
function dropConnectionOn(tag: string, pattern: string): string {
  return `
CREATE FUNCTION ${TRIGGER}() RETURNS event_trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_query() ILIKE '${pattern}' THEN
    PERFORM pg_terminate_backend(pg_backend_pid());
    PERFORM pg_sleep(5);
  END IF;
END
$$;
CREATE EVENT TRIGGER ${TRIGGER} ON ddl_command_start
  WHEN TAG IN ('${tag}')
  EXECUTE FUNCTION ${TRIGGER}();
`
}

/** The actor store's first table for `planMapping`, as consequent-postgres creates it on the type's first fetch or handle. */
const DROP_ON_ACTOR_STORE = dropConnectionOn('CREATE TABLE', '%planmapping_snapshot%')

/** The search store's function, the DDL that timed out in I-0079's second instance. */
const DROP_ON_SEARCH_STORE = dropConnectionOn('CREATE FUNCTION', '%set_planmapping_search_fields%')

const LET_STORE_THROUGH = `DROP EVENT TRIGGER IF EXISTS ${TRIGGER}`

const silentPoolLog: PgPoolLogger = { warn: () => {} }

function recordingBootLog(): { log: BootLogger, attempts: unknown[] } {
  const attempts: unknown[] = []
  return { log: { warn: (fields) => { attempts.push(fields.attempt) } }, attempts }
}

// Records the uncaught exceptions that arrive while a case runs.
function recordUncaught(): { errors: unknown[], stop: () => void } {
  const errors: unknown[] = []
  const onUncaught = (err: unknown) => errors.push(err)
  process.on('uncaughtException', onUncaught)
  return { errors, stop: () => process.off('uncaughtException', onUncaught) }
}

const CREATE_PLAN_MAPPING = {
  id: 'pm-1',
  tenant: 'acme',
  stripePriceId: 'price_golden_path_pro',
  name: 'Golden path pro',
  roles: [{ application: 'chronicle', role: 'golden-path-pro' }],
  unitAmount: 1000,
  currency: 'usd',
  interval: 'month',
}

describe('keep boot through a Postgres that drops a planMapping store -- real Postgres (I-0079)', () => {
  let container: StartedPostgreSqlContainer
  let admin: pg.Client
  let databases = 0
  // The test's own database, its pool, and a superuser connection to it that is never dropped.
  let pool: pg.Pool
  let dbAdmin: pg.Client
  let uncaught: ReturnType<typeof recordUncaught>

  // `src/server.ts`'s factory.
  const build = async (): Promise<ConsequentApi> => {
    const pgAdapters = initializePostgresAdapters({ pool })
    return initializeConsequent({
      actors: actorsPath,
      actorStore: pgAdapters.actor as never,
      eventStore: pgAdapters.event as never,
      searchAdapter: pgAdapters.search as never,
      logging: { level: 'error' },
    })
  }

  // Postgres comes back while boot waits before its next attempt.
  const letThrough = () => dbAdmin.query(LET_STORE_THROUGH).then(() => undefined)

  async function expectPlanMappingHandled(consequent: ConsequentApi): Promise<void> {
    const results = (await consequent.handle(CREATE_PLAN_MAPPING.id, 'planMapping.create', CREATE_PLAN_MAPPING)) as Array<{ rejected?: boolean }>
    expect(results.filter((r) => r?.rejected)).toEqual([])
    const instance = await consequent.fetch('planMapping', CREATE_PLAN_MAPPING.id)
    expect(instance!.state).toMatchObject({ tenant: 'acme', stripePriceId: 'price_golden_path_pro' })
    // consequent updates the search index after handle answers, without awaiting it.
    await vi.waitFor(async () => {
      const found = await consequent.find('planMapping', searchCriteria({ tenant: 'acme' }))
      expect(found.map((i) => i.state.id)).toEqual([CREATE_PLAN_MAPPING.id])
    })
  }


  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16').start()
    admin = new pg.Client({ connectionString: container.getConnectionUri() })
    await admin.connect()
  }, 90_000)

  afterAll(async () => {
    await admin?.end()
    await container?.stop()
  })

  beforeEach(async () => {
    const database = `boot_warm_${++databases}`
    await admin.query(`CREATE DATABASE ${database}`)
    const uri = new URL(container.getConnectionUri())
    uri.pathname = `/${database}`
    dbAdmin = new pg.Client({ connectionString: uri.toString() })
    await dbAdmin.connect()
    pool = createPgPool(uri.toString(), silentPoolLog)
    uncaught = recordUncaught()
  })

  afterEach(async () => {
    uncaught.stop()
    await pool.end()
    await dbAdmin.end()
  })

  it('leaves one consequent unable to handle a plan mapping once its store failed, as keep did after its restart', async () => {
    await dbAdmin.query(DROP_ON_ACTOR_STORE)
    const consequent = await build()

    // The first use of the type, as the first plan-mapping request after the restart.
    expect(await consequent.fetch('planMapping', 'pm-1')).toBeNull()
    await expect(
      consequent.handle(CREATE_PLAN_MAPPING.id, 'planMapping.create', CREATE_PLAN_MAPPING),
    ).rejects.toThrow(/reading 'actor'/)

    // Postgres is back, but this consequent keeps the failed adapter: only a fresh one recovers.
    await letThrough()
    await expect(
      consequent.handle(CREATE_PLAN_MAPPING.id, 'planMapping.create', CREATE_PLAN_MAPPING),
    ).rejects.toThrow(/reading 'actor'/)
    await expect(warmStores(consequent)).rejects.toBeInstanceOf(StoreUnavailableError)
    expect(uncaught.errors).toEqual([])
  })

  it('boots on a later attempt when the actor store fails, and handles a plan mapping', async () => {
    await dbAdmin.query(DROP_ON_ACTOR_STORE)
    const { log, attempts } = recordingBootLog()

    const consequent = await bootConsequent({ build, log, sleep: letThrough })

    expect(attempts).toEqual([1])
    await expectPlanMappingHandled(consequent)
    expect(uncaught.errors).toEqual([])
  })

  it('boots on a later attempt when the search store fails, as its DDL timed out in golden-path step 4c', async () => {
    await dbAdmin.query(DROP_ON_SEARCH_STORE)
    const { log, attempts } = recordingBootLog()

    const consequent = await bootConsequent({ build, log, sleep: letThrough })

    expect(attempts).toEqual([1])
    await expectPlanMappingHandled(consequent)
    expect(uncaught.errors).toEqual([])
  })

  it('boots when Postgres comes back only on the third attempt', async () => {
    await dbAdmin.query(DROP_ON_ACTOR_STORE)
    const { log, attempts } = recordingBootLog()
    let waits = 0
    const sleep = async () => { if (++waits === 2) await letThrough() }

    const consequent = await bootConsequent({ build, log, sleep })

    expect(attempts).toEqual([1, 2])
    await expectPlanMappingHandled(consequent)
    expect(uncaught.errors).toEqual([])
  })

  it('gives up with the actor store\'s error after the bound when the store stays down, with no wait between attempts', async () => {
    await dbAdmin.query(DROP_ON_ACTOR_STORE)
    const { log, attempts } = recordingBootLog()

    // No wait: each attempt checks out a connection at once after the drop
    // ended one. consequent-postgres 2.1.1 releases the failed client with its
    // error, so the pool destroys it and every attempt fails at the actor
    // store, never on a dead connection at another type's store (I-0089).
    const failure = bootConsequent({ build, log, sleep: async () => {} })

    await expect(failure).rejects.toBeInstanceOf(StoreUnavailableError)
    await expect(failure).rejects.toMatchObject({ actorType: 'planMapping' })
    expect(attempts).toHaveLength(BOOT_ATTEMPTS - 1)
    expect(uncaught.errors).toEqual([])
  })

  it('takes a client whose connection Postgres dropped out of the pool at once, so the next checkout gets a live one (I-0089)', async () => {
    const adapters = initializePostgresAdapters({ pool })

    await expect(
      adapters.client((client) => client.query('SELECT pg_terminate_backend(pg_backend_pid())')),
    ).rejects.toThrow(/terminating connection/)

    // With no wait: 2.1.0 pooled the dead client again, and this checkout took it.
    expect(pool.totalCount).toBe(0)
    const result = await adapters.client((client) => client.query('SELECT 1 AS live'))
    expect(result.rows).toEqual([{ live: 1 }])
    expect(uncaught.errors).toEqual([])
  })
})
