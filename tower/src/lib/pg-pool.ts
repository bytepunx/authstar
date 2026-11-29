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

/** How long a new connection may take to open: well inside portcullis's 5 s resolve timeout. */
export const PG_CONNECTION_TIMEOUT_MS = 2000

/** How long one query may run before pg fails it: under portcullis's 5 s, leaving room for the connect. */
export const PG_QUERY_TIMEOUT_MS = 4000

/** How long an idle client stays in the pool: pg's own default, written out so the set is in one place. */
export const PG_IDLE_TIMEOUT_MS = 30_000

/** The pino-style logger the pool logs through. */
export interface PgPoolLogger {
  warn(obj: Record<string, unknown>, msg: string): void
}

/** Builds a `pg` pool that logs a dropped connection instead of exiting, and times out a dead one. */
export function createPgPool(connectionString: string, log: PgPoolLogger): pg.Pool {
  const pool = new pg.Pool({
    connectionString,
    keepAlive: true,
    connectionTimeoutMillis: PG_CONNECTION_TIMEOUT_MS,
    query_timeout: PG_QUERY_TIMEOUT_MS,
    idleTimeoutMillis: PG_IDLE_TIMEOUT_MS,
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
