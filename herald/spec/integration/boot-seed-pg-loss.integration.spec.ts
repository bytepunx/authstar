import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pg from 'pg'
import { initialize as initializePostgresAdapters } from 'consequent-postgres'
import initializeConsequent from 'consequent'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createPgPool, type PgPoolLogger } from '../../src/lib/pg-pool.js'
import { bootConsequent, BOOT_ATTEMPTS, type BootLogger } from '../../src/lib/boot-consequent.js'
import { BUILT_IN_TEMPLATES, seedBuiltInTemplates, TemplateStoreUnavailableError } from '../../src/lib/seed-templates.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'

// I-0057 against a real Postgres. Herald crash-looped at boot when the shared
// Postgres dropped a connection while consequent-postgres created the
// `template` store, on seeding's first use of the type: consequent caches the
// failed store adapter and answers no instance, so main's seeding called
// `handle` into a null instance and threw reading 'actor' of null.
//
// The drop is made deterministic with an event trigger in the test's own
// database: on `CREATE TABLE` of `template_snapshot`, the first table
// consequent-postgres's actor store creates for the type, the backend ends its
// own connection with `pg_terminate_backend`, as a Postgres restart or a
// dropped connection would. `pg_sleep` after it is interrupted by the
// termination at once, so the DDL never runs and no timing is involved.
// Dropping the trigger stands for Postgres coming back.
//
// `build` below is `src/server.ts`'s factory: fresh consequent-postgres
// adapters on the one `createPgPool` pool, and a fresh consequent, per
// attempt.

const actorsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/actors')

const SEED_ID = BUILT_IN_TEMPLATES[0].templateId

const DROP_ON_TEMPLATE_STORE = `
CREATE FUNCTION drop_connection_on_template_store() RETURNS event_trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_query() ILIKE '%template_snapshot%' THEN
    PERFORM pg_terminate_backend(pg_backend_pid());
    PERFORM pg_sleep(5);
  END IF;
END
$$;
CREATE EVENT TRIGGER drop_connection_on_template_store ON ddl_command_start
  WHEN TAG IN ('CREATE TABLE')
  EXECUTE FUNCTION drop_connection_on_template_store();
`

const LET_TEMPLATE_STORE_THROUGH = 'DROP EVENT TRIGGER drop_connection_on_template_store'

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

describe('herald boot through a Postgres that drops the template store -- real Postgres (I-0057)', () => {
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
    const database = `boot_seed_${++databases}`
    await admin.query(`CREATE DATABASE ${database}`)
    const uri = new URL(container.getConnectionUri())
    uri.pathname = `/${database}`
    dbAdmin = new pg.Client({ connectionString: uri.toString() })
    await dbAdmin.connect()
    await dbAdmin.query(DROP_ON_TEMPLATE_STORE)
    pool = createPgPool(uri.toString(), silentPoolLog)
    uncaught = recordUncaught()
  })

  afterEach(async () => {
    uncaught.stop()
    await pool.end()
    await dbAdmin.end()
  })

  it('leaves one consequent unable to seed once the drop fails its template store, as main crashed on', async () => {
    const consequent = await build()

    await expect(seedBuiltInTemplates(consequent, () => {})).rejects.toBeInstanceOf(TemplateStoreUnavailableError)
    // Main's seeding went on to `handle`, which dispatches into the null instance: I-0057's TypeError.
    await expect(
      consequent.handle(SEED_ID, 'template.create', { templateId: SEED_ID }),
    ).rejects.toThrow(/reading 'actor'/)

    // Postgres is back, but this consequent keeps the failed adapter: only a fresh one recovers.
    await dbAdmin.query(LET_TEMPLATE_STORE_THROUGH)
    await expect(seedBuiltInTemplates(consequent, () => {})).rejects.toBeInstanceOf(TemplateStoreUnavailableError)
    expect(uncaught.errors).toEqual([])
  })

  it('boots on a later attempt and seeds the built-in template once, where the drop crashed herald', async () => {
    const seeded: string[] = []
    const seed = (built: ConsequentApi) => seedBuiltInTemplates(built, (msg) => seeded.push(msg))
    const { log, attempts } = recordingBootLog()
    // Postgres comes back while boot waits before its second attempt.
    const sleep = () => dbAdmin.query(LET_TEMPLATE_STORE_THROUGH).then(() => undefined)

    const consequent = await bootConsequent({ build, seed, log, sleep })

    expect(attempts).toEqual([1])
    expect(seeded).toHaveLength(BUILT_IN_TEMPLATES.length)
    const instance = await consequent.fetch('template', SEED_ID)
    expect((instance!.state as { createdAt?: string }).createdAt).toBeTruthy()

    // The next boot, as after a restart, finds the template and seeds nothing again.
    const again = await bootConsequent({ build, seed, log, sleep: async () => {} })
    expect(seeded).toHaveLength(BUILT_IN_TEMPLATES.length)
    expect((await again.fetch('template', SEED_ID))!.state).toMatchObject({ version: 1 })
    expect(uncaught.errors).toEqual([])
  })

  it('gives up with the named error after the bound when the template store stays down', async () => {
    const { log, attempts } = recordingBootLog()

    await expect(bootConsequent({ build, log, sleep: async () => {} })).rejects.toBeInstanceOf(TemplateStoreUnavailableError)

    expect(attempts).toHaveLength(BOOT_ATTEMPTS - 1)
    expect(uncaught.errors).toEqual([])
  })
})
