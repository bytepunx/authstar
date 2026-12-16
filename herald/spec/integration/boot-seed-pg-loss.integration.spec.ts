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

// Postgres comes back once: boot may wait more than once under host load, and a later wait finds the trigger gone (I-0080).
const LET_TEMPLATE_STORE_THROUGH = 'DROP EVENT TRIGGER IF EXISTS drop_connection_on_template_store'

const silentPoolLog: PgPoolLogger = { warn: () => {} }

// Records each failed attempt's number and error, so that a run that takes more attempts names why.
function recordingBootLog(): { log: BootLogger, attempts: unknown[], errors: unknown[] } {
  const attempts: unknown[] = []
  const errors: unknown[] = []
  const warn = (fields: Record<string, unknown>) => {
    attempts.push(fields.attempt)
    errors.push(fields.err instanceof Error ? fields.err.message : fields.err)
  }
  return { log: { warn }, attempts, errors }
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
    const { log, attempts, errors } = recordingBootLog()
    // Postgres comes back while boot waits before its second attempt.
    const sleep = () => dbAdmin.query(LET_TEMPLATE_STORE_THROUGH).then(() => undefined)

    const consequent = await bootConsequent({ build, seed, log, sleep })

    // Attempt 1 failed on the drop; a later attempt recovered, a third one under host load (I-0080).
    expect(attempts[0], `failed attempts' errors: ${JSON.stringify(errors)}`).toBe(1)
    expect(seeded).toHaveLength(BUILT_IN_TEMPLATES.length)
    const instance = await consequent.fetch('template', SEED_ID)
    expect((instance!.state as { createdAt?: string }).createdAt).toBeTruthy()

    // The next boot, as after a restart, finds the template and seeds nothing again.
    const again = await bootConsequent({ build, seed, log, sleep: async () => {} })
    expect(seeded).toHaveLength(BUILT_IN_TEMPLATES.length)
    expect((await again.fetch('template', SEED_ID))!.state).toMatchObject({ version: 1 })
    expect(uncaught.errors).toEqual([])
  })

  it('boots on a third attempt when the second fails after Postgres came back, letting Postgres come back once (I-0080)', async () => {
    const seeded: string[] = []
    let seeds = 0
    // Attempt 2 fails after Postgres came back, as a slow attempt under host load did in I-0080.
    const seed = async (built: ConsequentApi) => {
      if (++seeds === 2) throw new Error('attempt 2 failed after Postgres came back')
      await seedBuiltInTemplates(built, (msg) => seeded.push(msg))
    }
    const { log, attempts, errors } = recordingBootLog()
    // Boot waits before attempts 2 and 3, and Postgres comes back at each wait, as in the case above.
    const sleep = () => dbAdmin.query(LET_TEMPLATE_STORE_THROUGH).then(() => undefined)

    const consequent = await bootConsequent({ build, seed, log, sleep })

    expect(attempts).toEqual([1, 2])
    expect(errors[1]).toBe('attempt 2 failed after Postgres came back')
    expect(seeded).toHaveLength(BUILT_IN_TEMPLATES.length)
    expect((await consequent.fetch('template', SEED_ID))!.state).toMatchObject({ version: 1 })
    expect(uncaught.errors).toEqual([])
  })

  it('gives up with the named error after the bound when the template store stays down', async () => {
    const { log, attempts } = recordingBootLog()

    await expect(bootConsequent({ build, log, sleep: async () => {} })).rejects.toBeInstanceOf(TemplateStoreUnavailableError)

    expect(attempts).toHaveLength(BOOT_ATTEMPTS - 1)
    expect(uncaught.errors).toEqual([])
  })
})
