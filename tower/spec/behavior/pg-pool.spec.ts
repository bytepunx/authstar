import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it } from 'vitest'
import type pg from 'pg'
import {
  createPgPool,
  PG_CONNECTION_TIMEOUT_MS,
  PG_IDLE_TIMEOUT_MS,
  PG_QUERY_TIMEOUT_MS,
  type PgPoolLogger,
} from '../../src/lib/pg-pool.js'

// Behavior tier for tower's pg pool (I-0046): an `'error'` on the pool or on
// one of its clients is logged at `warn` and nothing throws, and the pool
// carries the timeouts that fail a query on a dead connection quickly. No
// database: the pool opens no connection until a query, and the errors are
// emitted by hand.

const PORTCULLIS_RESOLVE_TIMEOUT_MS = 5000

interface Line { level: 'warn', fields: Record<string, unknown>, msg: string }

function recordingLogger(): { log: PgPoolLogger, lines: Line[] } {
  const lines: Line[] = []
  return { log: { warn: (fields, msg) => lines.push({ level: 'warn', fields, msg }) }, lines }
}

describe('createPgPool', () => {
  let pool: pg.Pool | undefined

  afterEach(async () => {
    await pool?.end()
    pool = undefined
  })

  it('carries keepAlive and the timeouts, each under portcullis\'s resolve timeout', () => {
    const { log } = recordingLogger()
    pool = createPgPool('postgresql://tower@localhost:5432/tower', log)

    expect(pool.options).toMatchObject({
      connectionString: 'postgresql://tower@localhost:5432/tower',
      keepAlive: true,
      connectionTimeoutMillis: PG_CONNECTION_TIMEOUT_MS,
      query_timeout: PG_QUERY_TIMEOUT_MS,
      idleTimeoutMillis: PG_IDLE_TIMEOUT_MS,
    })
    expect(PG_CONNECTION_TIMEOUT_MS).toBeLessThan(PORTCULLIS_RESOLVE_TIMEOUT_MS)
    expect(PG_QUERY_TIMEOUT_MS).toBeLessThan(PORTCULLIS_RESOLVE_TIMEOUT_MS)
  })

  it('logs an error emitted on the pool at warn, and does not throw', () => {
    const { log, lines } = recordingLogger()
    pool = createPgPool('postgresql://tower@localhost:5432/tower', log)
    const err = new Error('Connection terminated unexpectedly')

    expect(() => pool!.emit('error', err, {} as pg.PoolClient)).not.toThrow()
    expect(lines).toHaveLength(1)
    expect(lines[0].level).toBe('warn')
    expect(lines[0].fields.err).toBe(err)
  })

  it('logs an error emitted on a connected client at warn, and does not throw', () => {
    const { log, lines } = recordingLogger()
    pool = createPgPool('postgresql://tower@localhost:5432/tower', log)
    const client = new EventEmitter()
    pool.emit('connect', client as unknown as pg.PoolClient)
    const err = new Error('Connection terminated unexpectedly')

    expect(() => client.emit('error', err)).not.toThrow()
    expect(lines).toHaveLength(1)
    expect(lines[0].level).toBe('warn')
    expect(lines[0].fields.err).toBe(err)
  })
})
