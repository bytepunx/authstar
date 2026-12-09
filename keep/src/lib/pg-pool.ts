import pg from 'pg'

// Keep's `pg` pool, built to survive the shared Postgres dropping a connection
// (I-0079). It mirrors tower's `tower/src/lib/pg-pool.ts` (I-0046, I-0064) and
// herald's `herald/src/lib/pg-pool.ts` (I-0057); the services share no
// package, so each keeps its own copy, as with `restart-on-bundle-change.ts`
// and `tower-tls.ts` (ADR-0113).
//
// Keep handed consequent-postgres only a connection string, so it built its
// own pool with no `'error'` listener and no timeouts. After keep's signet
// restart for the Stripe-key push (golden-path step 4c), its first request
// hung on a dead connection, and when Postgres dropped it, pg raised
// `Connection terminated unexpectedly` as an unhandled `'error'` event and
// keep exited. pg-pool re-emits a broken idle client's error on the pool, and
// a checked-out client emits its own; pg-pool has already removed the broken
// client by then, so the error is recoverable: it is logged at `warn` and the
// next query opens a fresh connection (logging.md).
//
// The timeouts make a connect or a query on a dead connection fail in seconds
// rather than hang on the dead socket, well inside golden-path step 4c's 120 s
// restart wait. Nothing of keep's own fixes the exact values; they are kept
// equal to tower's and herald's, so that the services on one shared Postgres
// behave alike.
//
// A pg-cursor gets a longer bound of its own, as in tower (I-0064). pg starts
// the query timer when a query is submitted and clears it only through the
// query's callback, which pg-cursor never calls, so the 4 s bound would cut
// off every cursor 4 s after it opened: consequent-postgres's
// `getEventStreamFor` reads an event stream through one, a row per round trip.

/** How long a new connection may take to open: fails a dead database in seconds, as tower's does. */
export const PG_CONNECTION_TIMEOUT_MS = 2000

/** How long one query may run before pg fails it: fails a dead connection in seconds, as tower's does. */
export const PG_QUERY_TIMEOUT_MS = 4000

/** How long a cursor (an event stream) may stay open before pg fails it: longer than a query, as tower's. */
export const PG_STREAM_TIMEOUT_MS = 25_000

/** How long an idle client stays in the pool: pg's own default, written out so the set is in one place. */
export const PG_IDLE_TIMEOUT_MS = 30_000

/** How many connections the pool may hold when the bundle sets no `dbPoolMax`: pg's own default, written out. */
export const PG_POOL_MAX_DEFAULT = 10

// The pool's `max` is the bundle's plain config field `dbPoolMax` (I-0093):
// every namespace of the kluster shares one small Postgres, so kluster's
// config sets it to 5 (`integration/config/authstar/keep.yaml`), and an
// install with a Postgres of its own may leave it unset.

/** Reads the pool's `max` from the bundle's `dbPoolMax`: the default when unset, refused unless a whole number of 1 or more. */
export function resolvePgPoolMax(bundle: Record<string, unknown>): number {
  const value = bundle.dbPoolMax
  if (value === undefined || value === null) return PG_POOL_MAX_DEFAULT
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new Error(`signet bundle dbPoolMax is ${JSON.stringify(value)}: it must be a whole number of 1 or more; fix keep's config, or leave it unset for ${PG_POOL_MAX_DEFAULT}`)
  }
  return value
}

/** What `createPgPool` takes beyond the connection string and the logger. */
export interface PgPoolOptions {
  /** The most connections the pool holds; `PG_POOL_MAX_DEFAULT` when left out. */
  max?: number
}

/** The pino-style logger the pool logs through. */
export interface PgPoolLogger {
  warn(obj: Record<string, unknown>, msg: string): void
}

/** A submittable query, such as a pg-cursor, as `pg.Client#query` takes it. */
interface Submittable {
  submit: (...args: unknown[]) => void
  query_timeout?: number
}

function isSubmittable(config: unknown): config is Submittable {
  return typeof config === 'object' && config !== null && typeof (config as Submittable).submit === 'function'
}

/** A `pg` client that gives a cursor with no `query_timeout` of its own `PG_STREAM_TIMEOUT_MS`. */
export class StreamBoundClient extends pg.Client {
  // pg reads `config.query_timeout` from the submitted object before the
  // pool's default, so setting it here bounds this cursor alone. The rest
  // signature stands for `pg.Client#query`'s overloads, which it forwards as
  // they are; `any` is their return, which differs by overload.
  override query(config: unknown, ...rest: unknown[]): any {
    if (isSubmittable(config) && config.query_timeout === undefined) {
      config.query_timeout = PG_STREAM_TIMEOUT_MS
    }
    return Reflect.apply(super.query, this, [config, ...rest])
  }
}

/** Builds a `pg` pool that logs a dropped connection instead of exiting, and times out a dead one. */
export function createPgPool(connectionString: string, log: PgPoolLogger, options: PgPoolOptions = {}): pg.Pool {
  const pool = new pg.Pool({
    connectionString,
    max: options.max ?? PG_POOL_MAX_DEFAULT,
    keepAlive: true,
    connectionTimeoutMillis: PG_CONNECTION_TIMEOUT_MS,
    query_timeout: PG_QUERY_TIMEOUT_MS,
    idleTimeoutMillis: PG_IDLE_TIMEOUT_MS,
    Client: StreamBoundClient,
  })
  pool.on('error', (err) => {
    log.warn({ err }, 'postgres idle connection lost')
  })
  pool.on('connect', (client) => {
    client.on('error', (err) => {
      log.warn({ err }, 'postgres connection lost')
    })
  })
  return pool
}
