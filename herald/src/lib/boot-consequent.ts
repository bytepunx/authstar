// Herald's boot store and seeding, retried within a deadline (I-0057, I-0084).
//
// consequent creates an actor type's store on the type's first use and
// caches that adapter promise per type. When the shared Postgres drops the
// connection while the store is created, consequent logs the failure,
// resolves no instance, and keeps the failed adapter for the life of that
// consequent: every later use of the type fails the same way. Seeding the
// built-in templates is `template`'s first use at boot, so a dropped
// connection then left herald unable to start until the kubelet restarted
// it, past golden-path step 5's 120 s restart wait.
//
// A retry inside one consequent cannot get past the cached adapter, so each
// attempt builds a fresh consequent through `build` and seeds again. Attempts
// go on, with waits of 1, 2, 4, then 8 s, until a 90 s boot deadline, so a
// Postgres stall of a minute (I-0084) is ridden out in one container rather
// than through the kubelet's back-off. Past the deadline herald gives up, and
// `server.ts` exits non-zero with the last error, inside the 120 s wait.
// `server.ts` wires it to the real consequent-postgres adapters.

import type { ConsequentApi } from './consequent-types.js'
import { seedBuiltInTemplates } from './seed-templates.js'

/** How long boot keeps building consequent and seeding, in milliseconds, from its first attempt: under golden-path step 5's 120 s restart wait. */
export const BOOT_DEADLINE_MS = 90_000

/** The wait, in milliseconds, before each attempt after the first; the last entry repeats until the deadline. */
export const BOOT_RETRY_DELAYS_MS: readonly number[] = [1000, 2000, 4000, 8000]

/** How many attempts fit when every wait is spent within the deadline, given the waits. */
export function attemptsWithin(deadlineMs: number, delaysMs: readonly number[]): number {
  let attempts = 1
  let waited = 0
  for (;;) {
    const delay = delaysMs[Math.min(attempts - 1, delaysMs.length - 1)] ?? 0
    if (delay <= 0 || waited + delay > deadlineMs) return attempts
    waited += delay
    attempts++
  }
}

/** The most attempts boot makes: those whose waits fit in BOOT_DEADLINE_MS (14). Slow attempts reach the deadline sooner. */
export const BOOT_ATTEMPTS = attemptsWithin(BOOT_DEADLINE_MS, BOOT_RETRY_DELAYS_MS)

/** The pino-style logger boot logs through. */
export interface BootLogger {
  warn(obj: Record<string, unknown>, msg: string): void
}

export interface BootConsequentOptions {
  /** Builds a fresh consequent, with fresh store adapters, for one attempt. */
  build: () => Promise<ConsequentApi>
  log: BootLogger
  /** Seeds a built consequent; seedBuiltInTemplates when not given. */
  seed?: (consequent: ConsequentApi) => Promise<void>
  /** No attempt starts later than this many milliseconds after the first; BOOT_DEADLINE_MS when not given. */
  deadlineMs?: number
  /** The most attempts; those whose waits fit in the deadline when not given. */
  attempts?: number
  /** The wait before attempt n + 2 is delaysMs[n]; the last entry repeats when there are more attempts than entries. */
  delaysMs?: readonly number[]
  sleep?: (ms: number) => Promise<void>
  /** The clock the deadline is measured on, in milliseconds; Date.now when not given. */
  now?: () => number
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** Builds consequent and seeds its built-in templates, building a fresh consequent and trying again on a failure, and throws the last error once the deadline or the attempts are spent. */
export async function bootConsequent(opts: BootConsequentOptions): Promise<ConsequentApi> {
  const deadline = opts.deadlineMs ?? BOOT_DEADLINE_MS
  const delays = opts.delaysMs ?? BOOT_RETRY_DELAYS_MS
  const attempts = opts.attempts ?? attemptsWithin(deadline, delays)
  const sleep = opts.sleep ?? defaultSleep
  const now = opts.now ?? (() => Date.now())
  const seed = opts.seed ?? ((consequent: ConsequentApi) => seedBuiltInTemplates(consequent, () => {}))

  const start = now()
  for (let attempt = 1; ; attempt++) {
    try {
      const consequent = await opts.build()
      await seed(consequent)
      return consequent
    } catch (err) {
      const delay = delays[Math.min(attempt - 1, delays.length - 1)] ?? 0
      const elapsed = now() - start
      // The last attempt's error is thrown, for the caller to log once.
      if (attempt >= attempts || elapsed + delay > deadline) throw err
      opts.log.warn({ err, attempt, attempts, elapsed_ms: elapsed, deadline_ms: deadline }, 'herald boot store or template seeding failed, retrying')
      await sleep(delay)
    }
  }
}
