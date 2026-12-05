import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import type pg from 'pg'
import { initialize as initializePostgresAdapters } from 'consequent-postgres'
import { createPgPool, PG_QUERY_TIMEOUT_MS, type PgPoolLogger } from '../../src/lib/pg-pool.js'

// I-0064 against a real Postgres: pg starts its query timer when a query is
// submitted and clears it only through the query's callback, which pg-cursor
// never calls. With the pool's 4 s `query_timeout` alone, every cursor
// consequent-postgres's `getEventStreamFor` opens was failed with
// `Query read timeout` 4 s after it was submitted, so an event stream still
// being read then (the activity feed's, `src/lib/activity-feed.ts`) failed.
// This spec reads a stream through consequent-postgres, wired as
// `src/server.ts` wires it, and pauses past the query timeout between rows:
// every event must still arrive. A plain query that outlives the query timeout
// must still fail within it, so I-0046's bound holds.

const silentLogger: PgPoolLogger = { warn: () => {} }

const EVENT_COUNT = 3

function eventId(n: number): string {
  return `evt-${String(n).padStart(4, '0')}`
}

describe('event-stream cursors and the query timeout -- real Postgres (I-0064)', () => {
  let container: StartedPostgreSqlContainer
  let connectionString: string
  let pool: pg.Pool

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16').start()
    connectionString = container.getConnectionUri()
  }, 90_000)

  afterAll(async () => {
    await container?.stop()
  })

  beforeEach(() => {
    pool = createPgPool(connectionString, silentLogger)
  })

  afterEach(async () => {
    await pool.end()
  })

  it('reads every event of a stream held open past the query timeout', async () => {
    const adapters = initializePostgresAdapters({ pool })
    const store = await adapters.event.create('streamtimeout')
    const actorId = 'actor-1'
    const createdOn = new Date().toISOString()
    await store.storeEvents(actorId, Array.from({ length: EVENT_COUNT }, (_, i) => ({
      id: eventId(i + 1),
      type: 'thing.happened',
      _createdOn: createdOn,
      vector: `a:${i + 1}`,
      n: i + 1,
    })))

    const stream = await store.getEventStreamFor(actorId, {})
    const iterator = stream[Symbol.asyncIterator]()
    const read: unknown[] = []

    const first = await iterator.next()
    expect(first.done).toBe(false)
    read.push(first.value.n)

    // Hold the cursor open past the pool's query timeout between two rows.
    await new Promise((resolve) => setTimeout(resolve, PG_QUERY_TIMEOUT_MS + 1000))

    for (let next = await iterator.next(); !next.done; next = await iterator.next()) {
      read.push(next.value.n)
    }

    expect(read).toEqual([1, 2, 3])
    await adapters.close()
  }, PG_QUERY_TIMEOUT_MS + 15_000)

  it('still fails a plain query that outlives the query timeout within the bound', async () => {
    const sleepSeconds = PG_QUERY_TIMEOUT_MS / 1000 + 2
    const started = Date.now()

    await expect(pool.query('SELECT pg_sleep($1)', [sleepSeconds])).rejects.toThrow('Query read timeout')

    expect(Date.now() - started).toBeLessThan(PG_QUERY_TIMEOUT_MS + 1500)
  }, PG_QUERY_TIMEOUT_MS + 15_000)
})
