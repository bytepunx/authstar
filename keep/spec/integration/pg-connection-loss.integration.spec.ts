import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pg from 'pg'
import { initialize as initializePostgresAdapters } from 'consequent-postgres'
import { createPgPool, PG_QUERY_TIMEOUT_MS, type PgPoolLogger } from '../../src/lib/pg-pool.js'

// Keep's pool against a real Postgres (I-0079), mirroring tower's spec for
// I-0046 and herald's for I-0057. Keep handed consequent-postgres only a
// connection string, so its pool had no 'error' listener and no timeouts:
// after keep's signet restart for the Stripe-key push (golden-path step 4c),
// its first request hung on a dead connection, and when the shared Postgres
// dropped it, pg emitted `'error'` with no listener and keep exited. This spec
// drops a connection on demand, by ending its backend with
// `pg_terminate_backend` from a second connection, and shows that a pool from
// `createPgPool` logs the drop at `warn`, raises no uncaught exception, opens
// a fresh connection for the next query, and fails a query that outlives its
// timeout within the bound. consequent-postgres 2.1.0 takes the pool with
// `initialize({ pool })`, as `src/server.ts`, `src/sync-pricing.ts`, and
// `src/report-tenant-scope.ts` give it, so a drop on its connections is heard
// the same way.

interface Line { fields: Record<string, unknown>, msg: string }

function recordingLogger(): { log: PgPoolLogger, lines: Line[] } {
  const lines: Line[] = []
  return { log: { warn: (fields, msg) => lines.push({ fields, msg }) }, lines }
}

// Records the uncaught exceptions that arrive while a case runs.
function recordUncaught(): { errors: unknown[], stop: () => void } {
  const errors: unknown[] = []
  const onUncaught = (err: unknown) => errors.push(err)
  process.on('uncaughtException', onUncaught)
  return { errors, stop: () => process.off('uncaughtException', onUncaught) }
}

async function waitFor(predicate: () => boolean, timeoutMs = 5000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error(`condition not met within ${timeoutMs} ms`)
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
}

async function backendPid(client: pg.PoolClient): Promise<number> {
  const { rows } = await client.query('SELECT pg_backend_pid() AS pid')
  return rows[0].pid as number
}

describe('pg connection loss -- real Postgres (I-0079)', () => {
  let container: StartedPostgreSqlContainer
  let connectionString: string
  // A second connection, never dropped, that ends the pool's backends.
  let admin: pg.Client
  let pool: pg.Pool
  let lines: Line[]
  let uncaught: ReturnType<typeof recordUncaught>

  const terminate = async (pid: number): Promise<void> => {
    const { rows } = await admin.query('SELECT pg_terminate_backend($1) AS ended', [pid])
    expect(rows[0].ended).toBe(true)
  }

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16').start()
    connectionString = container.getConnectionUri()
    admin = new pg.Client({ connectionString })
    await admin.connect()
  }, 90_000)

  afterAll(async () => {
    // Close every connection before the container stops, so none is dropped mid-query.
    await admin?.end()
    await container?.stop()
  })

  beforeEach(() => {
    const recorder = recordingLogger()
    lines = recorder.lines
    pool = createPgPool(connectionString, recorder.log)
    uncaught = recordUncaught()
  })

  afterEach(async () => {
    uncaught.stop()
    await pool.end()
  })

  it('logs an idle connection the server drops at warn, with no uncaught exception', async () => {
    const client = await pool.connect()
    const pid = await backendPid(client)
    client.release()

    await terminate(pid)
    await waitFor(() => lines.some((line) => line.msg === 'postgres idle connection lost'))

    const poolLine = lines.find((line) => line.msg === 'postgres idle connection lost')!
    expect(poolLine.fields.err).toBeInstanceOf(Error)
    expect(uncaught.errors).toEqual([])
  })

  it('logs a checked-out connection the server drops at warn, with no uncaught exception', async () => {
    const client = await pool.connect()
    const pid = await backendPid(client)

    await terminate(pid)
    await waitFor(() => lines.some((line) => line.msg === 'postgres connection lost'))

    const clientLine = lines.find((line) => line.msg === 'postgres connection lost')!
    expect(clientLine.fields.err).toBeInstanceOf(Error)
    // Released with its error, the broken client is discarded, not pooled again.
    client.release(clientLine.fields.err as Error)
    expect(pool.totalCount).toBe(0)
    expect(uncaught.errors).toEqual([])
  })

  it('answers the next query on a fresh connection after a drop', async () => {
    const client = await pool.connect()
    const pid = await backendPid(client)
    client.release()
    await terminate(pid)
    await waitFor(() => lines.some((line) => line.msg === 'postgres idle connection lost'))

    const { rows } = await pool.query('SELECT 1 AS one')

    expect(rows[0].one).toBe(1)
    expect(uncaught.errors).toEqual([])
  })

  it('fails a query that outlives the query timeout within the bound', async () => {
    const sleepSeconds = PG_QUERY_TIMEOUT_MS / 1000 + 2
    const started = Date.now()

    await expect(pool.query('SELECT pg_sleep($1)', [sleepSeconds])).rejects.toThrow(/timeout/i)

    expect(Date.now() - started).toBeLessThan(PG_QUERY_TIMEOUT_MS + 1500)
    expect(uncaught.errors).toEqual([])
  })

  it('logs a connection of consequent-postgres\'s adapters the server drops at warn, and the next query succeeds', async () => {
    const adapters = initializePostgresAdapters({ pool })
    const pid = await adapters.client(async (client) => {
      const { rows } = await client.query('SELECT pg_backend_pid() AS pid')
      return rows[0].pid as number
    })

    await terminate(pid)
    await waitFor(() => lines.some((line) => line.msg === 'postgres idle connection lost'))

    const one = await adapters.client(async (client) => (await client.query('SELECT 1 AS one')).rows[0].one as number)
    expect(one).toBe(1)
    expect(uncaught.errors).toEqual([])
    // close() leaves a pool it was given open: afterEach ends it.
    await adapters.close()
  })
})
