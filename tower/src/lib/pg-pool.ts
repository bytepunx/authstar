import pg from 'pg'

// Tower's `pg` pool, built to survive the shared Postgres dropping a
// connection (I-0046). pg-pool re-emits a broken idle client's error on the
// pool, and a checked-out client emits its own; with no listener, Node throws
// `Unhandled 'error' event` and tower exits. pg-pool has already removed the
// broken client by then, so the error is recoverable: it is logged at `warn`
// and the next query opens a fresh connection (logging.md).
//
// The timeouts are shorter than portcullis's 5 s identity-resolution timeout
// (`RESOLVE_TIMEOUT`, `portcullis/crates/authstar-middleware/src/identities.rs`),
// so a query on a dead connection fails in tower, which answers an error,
// before portcullis gives up on it.
//
// A pg-cursor gets a longer bound of its own (I-0064). pg starts the query
// timer when a query is submitted and clears it only through the query's
// callback, which pg-cursor never calls, so the 4 s bound would cut off every
// cursor 4 s after it opened: consequent-postgres's `getEventStreamFor` reads
// an event stream through one, a row per round trip, and the stream ended
// early. No stream is on the identity-resolution path, where consequent's
// actor fetch uses plain queries, so a cursor may take longer. Its bound stays
// under portcullis's 30 s default upstream timeout
// (`default_upstream_timeout`, `portcullis/crates/authstar-config/src/bundle.rs`),
// so a cursor on a dead connection still fails in tower first.

/** How long a new connection may take to open: well inside portcullis's 5 s resolve timeout. */
export const PG_CONNECTION_TIMEOUT_MS = 2000

/** How long one query may run before pg fails it: under portcullis's 5 s, leaving room for the connect. */
export const PG_QUERY_TIMEOUT_MS = 4000

/** How long a cursor (an event stream) may stay open before pg fails it: under portcullis's 30 s upstream timeout. */
export const PG_STREAM_TIMEOUT_MS = 25_000

/** How long an idle client stays in the pool: pg's own default, written out so the set is in one place. */
export const PG_IDLE_TIMEOUT_MS = 30_000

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
export function createPgPool(connectionString: string, log: PgPoolLogger): pg.Pool {
  const pool = new pg.Pool({
    connectionString,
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
