// Herald's boot store and seeding, retried within a bound (I-0057).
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
// attempt builds a fresh consequent through `build` and seeds again. The
// bound keeps a store that stays down from holding boot: herald gives up,
// and `server.ts` exits non-zero with the last error, well inside 120 s.
// `server.ts` wires it to the real consequent-postgres adapters.

import type { ConsequentApi } from './consequent-types.js'
import { seedBuiltInTemplates } from './seed-templates.js'

/** How many times boot builds consequent and seeds before it gives up. */
export const BOOT_ATTEMPTS = 5

/** The wait, in milliseconds, before each attempt after the first: 15 s in all, well inside golden-path step 5's 120 s. */
export const BOOT_RETRY_DELAYS_MS: readonly number[] = [1000, 2000, 4000, 8000]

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
  attempts?: number
  /** The wait before attempt n + 2 is delaysMs[n]; the last entry repeats when there are more attempts than entries. */
  delaysMs?: readonly number[]
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** Builds consequent and seeds its built-in templates, building a fresh consequent and trying again on a failure, and throws the last error once the attempts are spent. */
export async function bootConsequent(opts: BootConsequentOptions): Promise<ConsequentApi> {
  const attempts = opts.attempts ?? BOOT_ATTEMPTS
  const delays = opts.delaysMs ?? BOOT_RETRY_DELAYS_MS
  const sleep = opts.sleep ?? defaultSleep
  const seed = opts.seed ?? ((consequent: ConsequentApi) => seedBuiltInTemplates(consequent, () => {}))

  let lastError: unknown
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) {
      await sleep(delays[Math.min(attempt - 2, delays.length - 1)] ?? 0)
    }
    try {
      const consequent = await opts.build()
      await seed(consequent)
      return consequent
    } catch (err) {
      lastError = err
      // The last attempt's error is thrown, for the caller to log once.
      if (attempt < attempts) {
        opts.log.warn({ err, attempt, attempts }, 'herald boot store or template seeding failed, retrying')
      }
    }
  }
  throw lastError
}
