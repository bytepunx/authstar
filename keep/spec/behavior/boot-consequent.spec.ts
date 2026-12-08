import { describe, expect, it } from 'vitest'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import initialize from 'consequent'
import createMemoryAdapters from '../lib/memory-adapters.js'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import {
  bootConsequent,
  warmStores,
  BOOT_ATTEMPTS,
  BOOT_RETRY_DELAYS_MS,
  BOOT_WARM_ID,
  StoreUnavailableError,
} from '../../src/lib/boot-consequent.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'

// I-0079: a consequent whose store for a type failed to initialize keeps the
// failed adapter, so keep's boot creates every type's stores before the port
// opens and builds a fresh consequent for each attempt. The failing
// consequents here are real ones whose store library rejects `create`, as
// consequent-postgres does when its DDL times out or Postgres drops the
// connection while it creates a type's tables.

const actorsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/actors')

const DROPPED = 'Query read timeout'

/** A consequent on fresh in-memory adapters, with the given store libraries replaced. */
function consequentWith(overrides: Record<string, unknown>): Promise<ConsequentApi> {
  const adapters = createMemoryAdapters()
  return initialize({
    actors: actorsPath,
    actorStore: adapters.actorStore,
    actorCache: adapters.actorCache,
    eventStore: adapters.eventStore,
    eventCache: adapters.eventCache,
    searchAdapter: adapters.searchAdapter,
    logging: { level: 'none' },
    ...overrides,
  } as never)
}

const rejectingLib = { create: () => Promise.reject(new Error(DROPPED)) }

/** A consequent whose actor store fails to initialize, as keep's planMapping store did after its restart. */
const droppedActorStoreConsequent = () => consequentWith({ actorStore: rejectingLib })

function recordingLog() {
  const warnings: Record<string, unknown>[] = []
  return { warnings, log: { warn: (obj: Record<string, unknown>) => { warnings.push(obj) } } }
}

function recordingSleep() {
  const slept: number[] = []
  return { slept, sleep: async (ms: number) => { slept.push(ms) } }
}

/** Wraps a store library so that each type it creates, and each write to it, is recorded. */
function recordingLib<T extends { create: (type: string) => Promise<Record<string, unknown>> }>(lib: T, writes: string[]) {
  const created: string[] = []
  const wrapped = {
    create: async (type: string) => {
      created.push(type)
      const store = await lib.create(type)
      const recorded: Record<string, unknown> = { ...store }
      for (const name of ['store', 'storeEvents', 'storeEventPack']) {
        const fn = store[name]
        if (typeof fn === 'function') {
          recorded[name] = (...args: unknown[]) => {
            writes.push(`${name}:${type}`)
            return (fn as (...a: unknown[]) => unknown)(...args)
          }
        }
      }
      return recorded
    },
  }
  return { created, wrapped }
}

describe('warmStores', () => {
  it('creates every actor type\'s actor and event stores, and each searchable type\'s search store, storing nothing', async () => {
    const adapters = createMemoryAdapters()
    const writes: string[] = []
    const actor = recordingLib(adapters.actorStore, writes)
    const event = recordingLib(adapters.eventStore, writes)
    const search = recordingLib(adapters.searchAdapter as never, writes)
    const consequent = await consequentWith({
      actorStore: actor.wrapped,
      eventStore: event.wrapped,
      searchAdapter: search.wrapped,
    })

    await warmStores(consequent)

    const types = Object.keys(consequent.actors)
    const searchable = types.filter((t) => (consequent.actors[t].metadata.actor.searchableBy ?? []).length > 0)
    expect(types).toContain('planMapping')
    expect(new Set(actor.created)).toEqual(new Set(types))
    expect(new Set(event.created)).toEqual(new Set(types))
    expect(new Set(search.created)).toEqual(new Set(searchable))
    expect(searchable).toContain('planMapping')
    // No snapshot and no event: the warm-up only reads.
    expect(writes).toEqual([])
    // A later fetch of the warm id still finds no stored actor: only its default state.
    const warmed = await consequent.fetch('planMapping', BOOT_WARM_ID)
    expect(warmed!.state).toMatchObject({ tenant: '', status: 'active' })
  })

  it('throws naming the type when its actor store fails, where a fetch would answer no instance', async () => {
    const consequent = await droppedActorStoreConsequent()

    await expect(warmStores(consequent)).rejects.toBeInstanceOf(StoreUnavailableError)
    // The failed adapter is cached: this consequent cannot handle the type again.
    await expect(
      consequent.handle('pm-1', 'planMapping.create', { id: 'pm-1', tenant: 'acme' }),
    ).rejects.toThrow(/reading 'actor'/)
  })

  it('throws when a search store fails to initialize', async () => {
    const consequent = await consequentWith({ searchAdapter: rejectingLib })

    await expect(warmStores(consequent)).rejects.toThrow(/search adapter/)
  })
})

describe('bootConsequent', () => {
  it('builds a fresh consequent after a store that failed once, and returns one that handles a plan mapping', async () => {
    let builds = 0
    const build = () => (++builds === 1 ? droppedActorStoreConsequent() : buildInMemoryConsequent())
    const { warnings, log } = recordingLog()
    const { slept, sleep } = recordingSleep()

    const consequent = await bootConsequent({ build, log, sleep })

    expect(builds).toBe(2)
    expect(slept).toEqual([BOOT_RETRY_DELAYS_MS[0]])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatchObject({ attempt: 1, attempts: BOOT_ATTEMPTS })
    expect(warnings[0].err).toBeInstanceOf(StoreUnavailableError)

    await consequent.handle('pm-1', 'planMapping.create', { id: 'pm-1', tenant: 'acme', stripePriceId: 'price_1', name: 'Pro', roles: [] })
    const instance = await consequent.fetch('planMapping', 'pm-1')
    expect(instance!.state).toMatchObject({ tenant: 'acme', stripePriceId: 'price_1' })
  })

  it('gives up after the bound with the last error when the store stays down', async () => {
    let builds = 0
    const build = () => { builds++; return droppedActorStoreConsequent() }
    const { warnings, log } = recordingLog()
    const { slept, sleep } = recordingSleep()

    await expect(bootConsequent({ build, log, sleep })).rejects.toBeInstanceOf(StoreUnavailableError)

    expect(builds).toBe(BOOT_ATTEMPTS)
    expect(slept).toEqual([...BOOT_RETRY_DELAYS_MS])
    // The last attempt's error is thrown, not warned: the caller logs it once (logging.md).
    expect(warnings.map((w) => w.attempt)).toEqual([1, 2, 3, 4])
  })

  it('retries a build that throws, as when consequent itself cannot be initialized', async () => {
    let builds = 0
    const build = async () => {
      if (++builds < 3) throw new Error('connect ECONNREFUSED')
      return buildInMemoryConsequent()
    }
    const { warnings, log } = recordingLog()
    const { sleep } = recordingSleep()

    await bootConsequent({ build, log, sleep })

    expect(builds).toBe(3)
    expect(warnings.map((w) => w.attempt)).toEqual([1, 2])
  })

  it('repeats the last delay when there are more attempts than delays', async () => {
    const { log } = recordingLog()
    const { slept, sleep } = recordingSleep()

    await expect(bootConsequent({ build: droppedActorStoreConsequent, log, sleep, attempts: 4, delaysMs: [10, 20] }))
      .rejects.toBeInstanceOf(StoreUnavailableError)

    expect(slept).toEqual([10, 20, 20])
  })

  it('stays well inside golden-path step 4c\'s 120 s restart wait', () => {
    const waited = BOOT_RETRY_DELAYS_MS.slice(0, BOOT_ATTEMPTS - 1).reduce((a, b) => a + b, 0)
    expect(waited).toBeLessThanOrEqual(30_000)
  })
})
