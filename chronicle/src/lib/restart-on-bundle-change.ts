// The restart-lock branch of `server.ts` (I-0062, ADR-0121): close the app
// and chronicle's other resources, release signet's restart lock, and exit
// with RESTART_EXIT_CODE for the restart supervisor
// (`src/restart-supervisor.ts`) to start the server again in the same
// container. Before I-0062, `server.ts` called `process.exit(0)` before
// `lock.release()`, so it never released the lock and every restart ended the
// container.
//
// The release is bounded (I-0039, the cause of I-0029). `@bytepunx/signet-client`
// 0.9.0's `Lock.release()` half-closes the lock stream and waits for the
// server to end it, but signet's `holdLock` returns only when the RPC's
// context is cancelled, which a half-close does not do. Unbounded, the
// release never resolves and chronicle stays up with its port closed until the
// liveness probe kills it. Exiting after the bound closes the connection to
// signet, which cancels the RPC and frees the lock at once.

/** The exit code of a restart-lock exit, which the restart supervisor answers by starting the server again: EX_TEMPFAIL, which no other path exits with. */
export const RESTART_EXIT_CODE = 75

/** How long the restart path waits for signet to end the lock stream before exiting anyway. */
export const RESTART_LOCK_RELEASE_TIMEOUT_MS = 2000

/** The part of a signet restart lock the restart path needs. */
export interface ReleasableLock {
  release(): Promise<void>
}

/** The pino-style logger the restart path logs through; Fastify's `app.log` is one. */
export interface RestartLogger {
  info(obj: Record<string, unknown>, msg: string): void
  warn(obj: Record<string, unknown>, msg: string): void
}

export interface ShutDownForRestartOptions {
  close: () => Promise<void>
  lock: ReleasableLock
  log: RestartLogger
  releaseTimeoutMs?: number
}

type ReleaseOutcome = { kind: 'released' } | { kind: 'failed', err: unknown } | { kind: 'timed-out' }

/** Closes the app, then releases the restart lock, waiting at most the release timeout. */
export async function shutDownForRestart(opts: ShutDownForRestartOptions): Promise<void> {
  const timeoutMs = opts.releaseTimeoutMs ?? RESTART_LOCK_RELEASE_TIMEOUT_MS
  await opts.close()

  const started = Date.now()
  let timer: NodeJS.Timeout | undefined
  const outcome = await Promise.race<ReleaseOutcome>([
    opts.lock.release().then(
      () => ({ kind: 'released' as const }),
      (err: unknown) => ({ kind: 'failed' as const, err }),
    ),
    new Promise<ReleaseOutcome>((resolve) => {
      timer = setTimeout(() => resolve({ kind: 'timed-out' }), timeoutMs)
    }),
  ])
  clearTimeout(timer)

  const elapsed_ms = Date.now() - started
  switch (outcome.kind) {
    case 'released':
      opts.log.info({ elapsed_ms }, 'restart lock released')
      break
    case 'failed':
      opts.log.warn({ elapsed_ms, err: outcome.err }, 'restart lock release failed -- exiting; signet frees the lock when the connection closes')
      break
    case 'timed-out':
      opts.log.warn({ elapsed_ms, timeout_ms: timeoutMs }, 'restart lock release timed out -- exiting; signet frees the lock when the connection closes')
      break
  }
}

export interface RestartForBundleChangeOptions {
  /** Closes the app and every resource the server holds but the signet connection. */
  close: () => Promise<void>
  lock: ReleasableLock
  log: RestartLogger
  /** Closes the connection to signet, after the release. */
  closeSignet: () => void
  /** Ends the process with the code given. */
  exit: (code: number) => void
  releaseTimeoutMs?: number
}

/** The whole restart branch: closes the server, releases the lock within its bound, closes the signet connection, and exits with RESTART_EXIT_CODE. */
export async function restartForBundleChange(opts: RestartForBundleChangeOptions): Promise<void> {
  await shutDownForRestart({ close: opts.close, lock: opts.lock, log: opts.log, releaseTimeoutMs: opts.releaseTimeoutMs })
  opts.closeSignet()
  opts.exit(RESTART_EXIT_CODE)
}
