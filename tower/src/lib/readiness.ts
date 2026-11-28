// Tower's readiness check (telemetry.md, I-0051): each dependency tower needs
// to answer a request is checked with a short bound, and the result names the
// ones that failed. `GET /_ready` (`routes/health.ts`) answers from it, so a
// Kubernetes readiness probe keeps traffic off tower while a query on the
// tables `POST /identities/resolve` reads does not finish.

/**
 * How long one dependency check may take before it counts as failed.
 * Below portcullis's 5 s `RESOLVE_TIMEOUT` (`authstar-middleware/src/identities.rs`),
 * so a stall that would make portcullis give up on a resolve fails readiness first.
 */
export const READINESS_CHECK_TIMEOUT_MS = 2000

/** The identity search table `fetchIdentity` reads through consequent-postgres (`<type>_search`). */
export const IDENTITY_SEARCH_TABLE = 'identity_search'

/** One dependency check: resolves when the dependency answered, rejects otherwise. */
export type DependencyCheck = () => Promise<void>

/** The outcome of one named dependency check. */
export interface DependencyResult {
  name: string
  ok: boolean
  elapsed_ms: number
  error?: string
}

/** The outcome of a readiness check: ok when every dependency check passed. */
export interface ReadinessResult {
  ok: boolean
  failed: string[]
  checks: DependencyResult[]
}

/** Runs every dependency check, each bounded, and reports which failed. */
export type ReadinessCheck = () => Promise<ReadinessResult>

/** A readiness check with no dependencies, which always passes: `buildApp`'s default. */
export const alwaysReady: ReadinessCheck = async () => ({ ok: true, failed: [], checks: [] })

/** Builds a readiness check from named dependency checks, each failing after `timeoutMs`. */
export function createReadinessCheck(
  checks: Record<string, DependencyCheck>,
  opts: { timeoutMs?: number } = {},
): ReadinessCheck {
  const timeoutMs = opts.timeoutMs ?? READINESS_CHECK_TIMEOUT_MS
  return async () => {
    const results = await Promise.all(Object.entries(checks).map(([name, check]) => runBounded(name, check, timeoutMs)))
    const failed = results.filter((r) => !r.ok).map((r) => r.name)
    return { ok: failed.length === 0, failed, checks: results }
  }
}

async function runBounded(name: string, check: DependencyCheck, timeoutMs: number): Promise<DependencyResult> {
  const started = Date.now()
  let timer: NodeJS.Timeout | undefined
  const timedOut = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`did not answer within ${timeoutMs} ms`)), timeoutMs)
  })
  try {
    // A check that does not settle is abandoned here, not cancelled: the
    // Postgres checks below bound themselves on the server too, so the
    // connection they hold is returned to its pool once Postgres cancels.
    await Promise.race([Promise.resolve().then(check), timedOut])
    return { name, ok: true, elapsed_ms: Date.now() - started }
  } catch (err) {
    return { name, ok: false, elapsed_ms: Date.now() - started, error: (err as Error).message }
  } finally {
    clearTimeout(timer)
  }
}

/** The part of a pg client the Postgres checks use. */
export interface SqlClient {
  query(text: string): Promise<{ rows: Record<string, unknown>[] }>
}

/** Runs an operation on a pooled client and returns the client to its pool: consequent-postgres's `client(op)`. */
export type WithClient = <T>(op: (client: SqlClient) => Promise<T>) => Promise<T>

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/

/**
 * Checks that a read of `table` finishes within `timeoutMs`, on a client of
 * consequent-postgres's own pool, so a lock or a stall on that table fails it.
 * `statement_timeout`, set for this transaction alone, makes Postgres cancel
 * a read that waits on a lock, which returns the client to the pool. A table
 * not created yet passes: nothing reads it, so nothing can wait on it.
 */
export function tableReadCheck(withClient: WithClient, table: string, timeoutMs = READINESS_CHECK_TIMEOUT_MS): DependencyCheck {
  if (!IDENTIFIER.test(table)) throw new Error(`readiness check: ${JSON.stringify(table)} is not a plain table name`)
  return () => withClient(async (client) => {
    await client.query('BEGIN')
    try {
      await client.query(`SET LOCAL statement_timeout = ${Math.max(1, Math.floor(timeoutMs))}`)
      const { rows } = await client.query(`SELECT to_regclass('${table}') IS NOT NULL AS present`)
      if (rows[0]?.present) await client.query(`SELECT 1 FROM ${table} LIMIT 1`)
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw err
    }
  })
}

/** Checks that `SELECT 1` answers on a pool, such as tower's own contacts pool. */
export function selectOneCheck(pool: Pick<SqlClient, 'query'>): DependencyCheck {
  return async () => {
    await pool.query('SELECT 1')
  }
}
