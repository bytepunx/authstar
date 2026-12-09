import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it, vi } from 'vitest'
import pg from 'pg'
import {
  createPgPool,
  PG_CONNECTION_TIMEOUT_MS,
  PG_IDLE_TIMEOUT_MS,
  PG_POOL_MAX_DEFAULT,
  PG_QUERY_TIMEOUT_MS,
  PG_STREAM_TIMEOUT_MS,
  resolvePgPoolMax,
  StreamBoundClient,
  type PgPoolLogger,
} from '../../src/lib/pg-pool.js'

// Behavior tier for tower's pg pool (I-0046): an `'error'` on the pool or on
// one of its clients is logged at `warn` and nothing throws, and the pool
// carries the timeouts that fail a query on a dead connection quickly. A
// cursor gets a longer bound of its own, so an event stream is not cut off at
// the query timeout (I-0064). The pool's size comes from the bundle's
// `dbPoolMax`, which the kluster sets small for its shared Postgres (I-0093).
// No database: the pool opens no connection until
// a query, the errors are emitted by hand, and pg's own `query` is replaced by
// a spy that records what the client forwards to it.

const PORTCULLIS_RESOLVE_TIMEOUT_MS = 15_000
const PORTCULLIS_UPSTREAM_TIMEOUT_MS = 30_000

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
      max: PG_POOL_MAX_DEFAULT,
      connectionTimeoutMillis: PG_CONNECTION_TIMEOUT_MS,
      query_timeout: PG_QUERY_TIMEOUT_MS,
      idleTimeoutMillis: PG_IDLE_TIMEOUT_MS,
      Client: StreamBoundClient,
    })
    expect(PG_CONNECTION_TIMEOUT_MS).toBeLessThan(PORTCULLIS_RESOLVE_TIMEOUT_MS)
    expect(PG_QUERY_TIMEOUT_MS).toBeLessThan(PORTCULLIS_RESOLVE_TIMEOUT_MS)
  })

  it('opens at most the max it is given', () => {
    const { log } = recordingLogger()
    pool = createPgPool('postgresql://tower@localhost:5432/tower', log, { max: 5 })

    expect(pool.options.max).toBe(5)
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

describe('resolvePgPoolMax', () => {
  it('answers pg\'s default of 10 when the bundle sets no dbPoolMax', () => {
    expect(PG_POOL_MAX_DEFAULT).toBe(10)
    expect(resolvePgPoolMax({})).toBe(PG_POOL_MAX_DEFAULT)
    expect(resolvePgPoolMax({ dbPoolMax: null })).toBe(PG_POOL_MAX_DEFAULT)
  })

  it('answers the bundle\'s dbPoolMax when it is a whole number of 1 or more', () => {
    expect(resolvePgPoolMax({ dbPoolMax: 5 })).toBe(5)
    expect(resolvePgPoolMax({ dbPoolMax: 1 })).toBe(1)
  })

  it.each([0, -1, 2.5, Number.NaN, '5', true, [5], { max: 5 }])('refuses dbPoolMax %j, naming the field and what it must be', (value) => {
    expect(() => resolvePgPoolMax({ dbPoolMax: value })).toThrow(/dbPoolMax .*whole number of 1 or more/)
  })
})

describe('StreamBoundClient', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  // pg's own query, replaced so that nothing is queued or timed.
  function spyOnPgQuery() {
    return vi.spyOn(pg.Client.prototype, 'query').mockImplementation(() => undefined as never)
  }

  function cursorLike(queryTimeout?: number): { submit: () => void, query_timeout?: number } {
    return queryTimeout === undefined ? { submit: () => {} } : { submit: () => {}, query_timeout: queryTimeout }
  }

  it('gives a cursor with no query_timeout of its own the stream bound, under portcullis\'s upstream timeout', () => {
    const spy = spyOnPgQuery()
    const cursor = cursorLike()

    new StreamBoundClient().query(cursor)

    expect(cursor.query_timeout).toBe(PG_STREAM_TIMEOUT_MS)
    expect(spy).toHaveBeenCalledWith(cursor)
    expect(PG_STREAM_TIMEOUT_MS).toBeGreaterThan(PG_QUERY_TIMEOUT_MS)
    expect(PG_STREAM_TIMEOUT_MS).toBeLessThan(PORTCULLIS_UPSTREAM_TIMEOUT_MS)
  })

  it('leaves a cursor\'s own query_timeout as it is', () => {
    spyOnPgQuery()
    const cursor = cursorLike(1234)

    new StreamBoundClient().query(cursor)

    expect(cursor.query_timeout).toBe(1234)
  })

  it('gives a plain query no timeout of its own, so the pool\'s query timeout bounds it', () => {
    const spy = spyOnPgQuery()
    const config = { text: 'SELECT 1' }
    const callback = () => {}

    new StreamBoundClient().query(config, ['a'], callback)
    new StreamBoundClient().query('SELECT 2')

    expect(config).toEqual({ text: 'SELECT 1' })
    expect(spy).toHaveBeenNthCalledWith(1, config, ['a'], callback)
    expect(spy).toHaveBeenNthCalledWith(2, 'SELECT 2')
  })
})
