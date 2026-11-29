// The restart supervisor's behaviour (I-0041): run the server as a child and
// start it again when it exits for a signet restart, so the container never
// exits for one and the kubelet never backs off a second restart within
// minutes. Each restart is still a fresh process with a fresh bundle fetch
// (ADR-0004). `src/restart-supervisor.ts` wires it to a real child process.

import { RESTART_EXIT_CODE } from './restart-on-bundle-change.js'

/** How many restarts the supervisor makes within the window before it exits and leaves a restart loop to the kubelet's back-off. */
export const RESTART_LIMIT = 5

/** The window, in milliseconds, that RESTART_LIMIT counts restarts over. */
export const RESTART_WINDOW_MS = 60_000

/** How the server child ended: an exit code, or the signal that killed it. */
export interface ServerExit {
  code: number | null
  signal: NodeJS.Signals | null
}

/** The part of a running server child the supervisor needs. */
export interface ServerChild {
  kill(signal: NodeJS.Signals): void
}

/** The pino-style logger the supervisor logs through. */
export interface SupervisorLogger {
  info(obj: Record<string, unknown>, msg: string): void
  error(obj: Record<string, unknown>, msg: string): void
}

export interface SuperviseServerOptions {
  /** Starts the server child and calls onExit once when it ends. */
  start: (onExit: (exit: ServerExit) => void) => ServerChild
  /** Ends the supervisor, and with it the container, with the code given. */
  exit: (code: number) => void
  log: SupervisorLogger
  /** The number of a signal, as os.constants.signals gives it. */
  signalNumber: (signal: NodeJS.Signals) => number
  now?: () => number
  restartLimit?: number
  restartWindowMs?: number
}

/** A running supervisor. */
export interface Supervisor {
  /** Passes a shutdown signal to the server; once it ends, the supervisor exits with its code rather than starting it again. */
  forward(signal: NodeJS.Signals): void
}

/** Starts the server and starts it again each time it exits with RESTART_EXIT_CODE, within RESTART_LIMIT per RESTART_WINDOW_MS; any other end of the server ends the supervisor with the server's code. */
export function superviseServer(opts: SuperviseServerOptions): Supervisor {
  const now = opts.now ?? Date.now
  const limit = opts.restartLimit ?? RESTART_LIMIT
  const windowMs = opts.restartWindowMs ?? RESTART_WINDOW_MS
  const restarts: number[] = []
  let stopping = false
  let child: ServerChild

  const onExit = ({ code, signal }: ServerExit): void => {
    if (code === RESTART_EXIT_CODE && !stopping) {
      const at = now()
      while (restarts.length > 0 && at - (restarts[0] as number) >= windowMs) restarts.shift()
      if (restarts.length >= limit) {
        opts.log.error({ restarts: restarts.length, window_ms: windowMs }, 'server restarted too often -- exiting for the kubelet to restart the container')
        opts.exit(RESTART_EXIT_CODE)
        return
      }
      restarts.push(at)
      opts.log.info({ restarts_in_window: restarts.length }, 'server exited for a restart -- starting it again')
      child = opts.start(onExit)
      return
    }
    const exitCode = code ?? 128 + (signal === null ? 0 : opts.signalNumber(signal))
    const fields = { code, signal, exit_code: exitCode }
    if (exitCode === 0) opts.log.info(fields, 'server exited -- exiting')
    else opts.log.error(fields, 'server failed -- exiting')
    opts.exit(exitCode)
  }

  child = opts.start(onExit)
  return {
    forward(signal) {
      stopping = true
      child.kill(signal)
    },
  }
}
