import {
  BundleWatch,
  acquireLockWithStream,
  lockStreamFromGrpc,
  runWatchLoop,
  watchStreamFromGrpc,
  type WatchStream,
  type WorkloadConnection,
} from '@bytepunx/signet-client'

// Signet's coordinated-restart wait, dialing signet afresh for each stream
// (S-0099).
//
// `@bytepunx/signet-client` 0.9.0's `dialWorkload` fetches the workload SVID
// once per dial and builds static mTLS credentials from it, with no
// rotation. Its `waitForRestart` re-opens the `WatchServiceBundle` stream on
// the client it was given after every error (`runWatchLoop`), and swallows
// the error. With the client dialed at startup, every re-open once that SVID
// has expired presents the expired certificate, signet refuses it, and the
// wait never sees a bundle change, so chronicle never restarts for one.
// `spec/behavior/signet-restart-client.spec.ts` shows it. The signet write
// clients had the same flaw and were fixed the same way (I-0077, S-0091).
//
// This wait dials for each watch stream it opens, closing that connection
// when the stream ends, and dials once more for the restart-lock stream, so
// each stream presents an SVID fetched when it opened.

/** Opens a new workload connection to signet, fetching a current SVID; `() => dialWorkload({ address, trustDomain })` in production. */
export type SignetDial = () => Promise<WorkloadConnection>

/** A held signet restart lock whose release also closes the connection it was acquired on. */
export interface RestartLock {
  /** Identifies this lock acquisition, for logging. */
  readonly token: string
  /** Resolves if the lock is lost before release; never settles after a clean release. */
  readonly lost: Promise<Error>
  /** Releases the lock, then closes its connection. */
  release(): Promise<void>
  /** Closes the lock's connection at once, which cancels the lock RPC and frees the lock. */
  close(): void
}

/** Options for waitForRestartDialingPerStream. */
export interface WaitForRestartOptions {
  signal?: AbortSignal
}

/** Waits for the next bundle change, debounced by debounceMs, then acquires the restart lock, dialing signet afresh for each stream it opens. */
export async function waitForRestartDialingPerStream(
  dial: SignetDial,
  namespace: string,
  service: string,
  ttlSeconds: number,
  debounceMs: number,
  opts: WaitForRestartOptions = {},
): Promise<RestartLock> {
  const signal = opts.signal
  await waitForChange(dial, namespace, service, debounceMs, signal)

  const conn = await dial()
  try {
    const lock = await acquireLockWithStream(
      lockStreamFromGrpc(conn.client.acquireRestartLock()),
      namespace,
      service,
      ttlSeconds,
      { signal },
    )
    // Not closed on acquisition: I-0039's bounded release relies on closing
    // this connection, with close() or the process's exit, which cancels the
    // lock RPC.
    void lock.lost.then(() => conn.close())
    return {
      get token() { return lock.token },
      lost: lock.lost,
      async release() {
        try {
          await lock.release()
        } finally {
          conn.close()
        }
      },
      close() {
        conn.close()
      },
    }
  } catch (err) {
    conn.close()
    throw err
  }
}

// Resolves once a bundle change has been seen and debounceMs has passed with
// no further change; rejects if signal aborts first. Every watch connection
// is closed by the time it settles.
async function waitForChange(
  dial: SignetDial,
  namespace: string,
  service: string,
  debounceMs: number,
  signal: AbortSignal | undefined,
): Promise<void> {
  const watching = new AbortController()
  const stopWatching = () => watching.abort()
  if (signal?.aborted) stopWatching()
  else signal?.addEventListener('abort', stopWatching, { once: true })

  const open = async (): Promise<WatchStream> => {
    const conn = await dial()
    if (watching.signal.aborted) {
      conn.close()
      throw abortedError(signal)
    }
    let stream: ReturnType<WorkloadConnection['client']['watchServiceBundle']>
    try {
      stream = conn.client.watchServiceBundle({ namespace, service })
    } catch (err) {
      conn.close()
      throw err
    }
    const onAbort = () => {
      stream.cancel()
      conn.close()
    }
    const onDone = () => {
      watching.signal.removeEventListener('abort', onAbort)
      conn.close()
    }
    watching.signal.addEventListener('abort', onAbort, { once: true })
    stream.on('error', onDone)
    stream.on('end', onDone)
    return watchStreamFromGrpc(stream)
  }

  const watch = new BundleWatch()
  const loop = runWatchLoop(open, watch, { signal: watching.signal })
  try {
    if (!(await watch.next())) throw abortedError(signal)
    if (debounceMs > 0) await debounceUntilQuiet(watch, debounceMs, signal)
  } finally {
    signal?.removeEventListener('abort', stopWatching)
    stopWatching()
    await loop
  }
}

async function debounceUntilQuiet(watch: BundleWatch, debounceMs: number, signal: AbortSignal | undefined): Promise<void> {
  for (;;) {
    let timer: NodeJS.Timeout | undefined
    const quiet = new Promise<'quiet'>((resolve) => {
      timer = setTimeout(() => resolve('quiet'), debounceMs)
    })
    const winner = await Promise.race([watch.next(), quiet])
    clearTimeout(timer)
    if (winner === 'quiet') return
    if (!winner) throw abortedError(signal)
  }
}

function abortedError(signal: AbortSignal | undefined): Error {
  return new Error('signet: waitForRestart aborted', { cause: signal?.reason })
}
