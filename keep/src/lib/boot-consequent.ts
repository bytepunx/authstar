// Keep's boot store warm-up, retried within a bound (I-0079).
//
// consequent creates an actor type's stores on the type's first use: the
// actor store and the event store on its first `fetch` or `handle`, the
// search store on its first `find` or search update. consequent-postgres
// runs DDL there (`CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION
// set_<type>_search_fields`). consequent caches the actor and event store
// adapter promises per type even when they reject
// (`consequent/dist/actors.js` and `events.js`, `getAdapter`), and answers
// a fetch through a failed actor store with no instance, so every later
// `handle` of the type fails reading 'actor' of null
// (`consequent/dist/dispatch.js`, `onInstance`).
//
// After keep's signet restart for the Stripe-key push (golden-path step 4c),
// the first plan-mapping request ran that DDL, hit `createPgPool`'s 4 s query
// bound, and left that consequent unable to handle a plan mapping for the
// life of the process. So keep creates every type's stores here, before its
// port opens, as tower warms its identity search store (I-0051). A retry
// inside one consequent cannot get past the cached adapter, so each attempt
// builds a fresh consequent through `build` and warms again, as herald's
// boot does (I-0057). The bound keeps a store that stays down from holding
// boot: keep gives up, and `server.ts` exits non-zero with the last error,
// for the restart supervisor and the kubelet to start it again.

import { searchCriteria, type ConsequentApi } from './consequent-types.js'

/** How many times boot builds consequent and warms its stores before it gives up. */
export const BOOT_ATTEMPTS = 5

/** The wait, in milliseconds, before each attempt after the first: 15 s in all, well inside golden-path step 4c's 120 s restart wait. */
export const BOOT_RETRY_DELAYS_MS: readonly number[] = [1000, 2000, 4000, 8000]

/**
 * The id the warm-up fetches for each type. No actor has it: the fetch
 * builds the type's default state in memory and stores no snapshot or event.
 * consequent-postgres records the id's system-id mapping the first time,
 * one row per type in its id-map table, which later boots find again.
 */
export const BOOT_WARM_ID = 'keep-boot-warm'

/** A type's store failed to initialize while boot warmed it. */
export class StoreUnavailableError extends Error {
  constructor(readonly actorType: string) {
    super(`keep could not initialize the actor store for '${actorType}': check that Postgres is reachable and takes keep's DDL`)
    this.name = 'StoreUnavailableError'
  }
}

/** Creates every actor type's actor, event, and search stores in a consequent, without storing an event or snapshot. */
export async function warmStores(consequent: ConsequentApi): Promise<void> {
  // One type at a time: each store's DDL takes a pool connection, and keep's
  // types are few, so the warm-up stays well under a second when Postgres is up.
  for (const [type, registration] of Object.entries(consequent.actors)) {
    const searchableBy = registration.metadata.actor.searchableBy ?? []
    if (searchableBy.length > 0) {
      // An empty value on the type's first searchable field matches no actor:
      // every keep type's first field is its tenant slug, never empty.
      // consequent does not cache a search store that failed, so find throws.
      await consequent.find(type, searchCriteria({ [searchableBy[0]]: '' }))
    }
    // Creates the actor store, then the event store (consequent/dist/manager.js
    // reads the instance's events). readOnly: never snapshot on this read.
    const instance = await consequent.fetch(type, BOOT_WARM_ID, true)
    if (!instance) throw new StoreUnavailableError(type)
  }
}

/** The pino-style logger boot logs through. */
export interface BootLogger {
  warn(obj: Record<string, unknown>, msg: string): void
}

export interface BootConsequentOptions {
  /** Builds a fresh consequent, with fresh store adapters, for one attempt. */
  build: () => Promise<ConsequentApi>
  log: BootLogger
  /** Warms a built consequent's stores; warmStores when not given. */
  warm?: (consequent: ConsequentApi) => Promise<void>
  attempts?: number
  /** The wait before attempt n + 2 is delaysMs[n]; the last entry repeats when there are more attempts than entries. */
  delaysMs?: readonly number[]
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** Builds consequent and warms every actor type's stores, building a fresh consequent and trying again on a failure, and throws the last error once the attempts are spent. */
export async function bootConsequent(opts: BootConsequentOptions): Promise<ConsequentApi> {
  const attempts = opts.attempts ?? BOOT_ATTEMPTS
  const delays = opts.delaysMs ?? BOOT_RETRY_DELAYS_MS
  const sleep = opts.sleep ?? defaultSleep
  const warm = opts.warm ?? warmStores

  let lastError: unknown
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) {
      await sleep(delays[Math.min(attempt - 2, delays.length - 1)] ?? 0)
    }
    try {
      const consequent = await opts.build()
      await warm(consequent)
      return consequent
    } catch (err) {
      lastError = err
      // The last attempt's error is thrown, for the caller to log once.
      if (attempt < attempts) {
        opts.log.warn({ err, attempt, attempts }, 'keep boot store warm-up failed, retrying')
      }
    }
  }
  throw lastError
}
