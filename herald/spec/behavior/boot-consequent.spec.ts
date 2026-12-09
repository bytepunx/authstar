import { afterEach, describe, expect, it, vi } from 'vitest'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import initialize from 'consequent'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { attemptsWithin, bootConsequent, BOOT_ATTEMPTS, BOOT_DEADLINE_MS, BOOT_RETRY_DELAYS_MS } from '../../src/lib/boot-consequent.js'
import { seedBuiltInTemplates, TemplateStoreUnavailableError } from '../../src/lib/seed-templates.js'
import { resolveCurrentTemplate } from '../../src/lib/template-lookup.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'

// I-0057: a consequent whose `template` store failed to initialize keeps the
// failed adapter, so herald's boot builds a fresh consequent for each attempt.
// The failing consequent here is a real one whose actor store library
// rejects `create`, as consequent-postgres does when Postgres drops the
// connection while it creates a type's tables.

const actorsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/actors')

function droppedConnectionConsequent(): Promise<ConsequentApi> {
  const actorStore = { create: () => Promise.reject(new Error('Connection terminated unexpectedly')) }
  return initialize({ actors: actorsPath, actorStore: actorStore as never, logging: { level: 'none' } })
}

function recordingLog() {
  const warnings: Record<string, unknown>[] = []
  return { warnings, log: { warn: (obj: Record<string, unknown>) => { warnings.push(obj) } } }
}

function recordingSleep() {
  const slept: number[] = []
  return { slept, sleep: async (ms: number) => { slept.push(ms) } }
}

describe('bootConsequent', () => {
  it('builds a fresh consequent after a store that failed once, and seeds the template once', async () => {
    let builds = 0
    const build = () => (++builds === 1 ? droppedConnectionConsequent() : buildInMemoryConsequent())
    const seeded: string[] = []
    const { warnings, log } = recordingLog()
    const { slept, sleep } = recordingSleep()

    const consequent = await bootConsequent({
      build,
      log,
      sleep,
      seed: (c) => seedBuiltInTemplates(c, (msg) => seeded.push(msg)),
    })

    expect(builds).toBe(2)
    expect(seeded).toHaveLength(1)
    expect(slept).toEqual([BOOT_RETRY_DELAYS_MS[0]])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatchObject({ attempt: 1, attempts: BOOT_ATTEMPTS })
    expect(warnings[0].err).toBeInstanceOf(TemplateStoreUnavailableError)

    const resolved = await resolveCurrentTemplate(consequent, 'acme', 'invite-sent')
    expect(resolved!.version).toBe(1)
  })

  it('seeds the built-in templates by default', async () => {
    const { log } = recordingLog()

    const consequent = await bootConsequent({ build: buildInMemoryConsequent, log })

    const instance = await consequent.fetch('template', 'seed-invite-sent-v1')
    expect((instance!.state as { createdAt?: string }).createdAt).toBeTruthy()
  })

  it('gives up after the attempts that fit in the deadline, with the last error, when the store stays down', async () => {
    let builds = 0
    const build = () => { builds++; return droppedConnectionConsequent() }
    const { warnings, log } = recordingLog()
    const { slept, sleep } = recordingSleep()

    await expect(bootConsequent({ build, log, sleep })).rejects.toBeInstanceOf(TemplateStoreUnavailableError)

    expect(builds).toBe(BOOT_ATTEMPTS)
    expect(slept.slice(0, 4)).toEqual([...BOOT_RETRY_DELAYS_MS])
    expect(slept.slice(4).every((ms) => ms === 8000)).toBe(true)
    expect(slept.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(BOOT_DEADLINE_MS)
    // The last attempt's error is thrown, not warned: the caller logs it once (logging.md).
    expect(warnings.map((w) => w.attempt)).toEqual(Array.from({ length: BOOT_ATTEMPTS - 1 }, (_, i) => i + 1))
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

    await expect(bootConsequent({ build: droppedConnectionConsequent, log, sleep, attempts: 4, delaysMs: [10, 20] }))
      .rejects.toBeInstanceOf(TemplateStoreUnavailableError)

    expect(slept).toEqual([10, 20, 20])
  })

  it('fits every wait in a 90 s deadline, under golden-path step 5\'s 120 s restart wait', () => {
    expect(BOOT_DEADLINE_MS).toBe(90_000)
    expect(BOOT_ATTEMPTS).toBe(14)
    expect(attemptsWithin(15_000, BOOT_RETRY_DELAYS_MS)).toBe(5)
    expect(attemptsWithin(0, BOOT_RETRY_DELAYS_MS)).toBe(1)
  })

  it('stops at the deadline when attempts are slow, before the attempts are spent', async () => {
    let clock = 0
    const { warnings, log } = recordingLog()
    const build = async () => { clock += 20_000; throw new Error('connect ETIMEDOUT') }
    const sleep = async (ms: number) => { clock += ms }

    await expect(bootConsequent({ build, log, sleep, now: () => clock })).rejects.toThrow('connect ETIMEDOUT')

    // 20 s, wait 1 s, 41 s, wait 2 s, 63 s, wait 4 s, 87 s: an 8 s wait would pass 90 s.
    expect(warnings.map((w) => w.attempt)).toEqual([1, 2, 3])
    expect(clock).toBe(87_000)
  })
})

// I-0084: the shared Postgres stalled for about a minute after herald's
// signet-coordinated restart. The old boot gave up after 5 attempts over
// 15 s and herald went into the kubelet's back-off, past the 120 s wait.
describe('bootConsequent through a Postgres stall, on fake timers', () => {
  afterEach(() => { vi.useRealTimers() })

  // Building a consequent reads its actors from disk, which fake timers do
  // not run, so this yields to real I/O between firing the next boot wait.
  async function settle<T>(promise: Promise<T>): Promise<T> {
    let done = false
    const tracked = promise.finally(() => { done = true })
    tracked.catch(() => {})
    while (!done) {
      await new Promise((resolve) => setImmediate(resolve))
      if (vi.getTimerCount() > 0) await vi.advanceTimersToNextTimerAsync()
    }
    return tracked
  }

  function storeDownFor(ms: number) {
    const start = Date.now()
    let builds = 0
    const build = () => {
      builds++
      return Date.now() - start < ms ? droppedConnectionConsequent() : buildInMemoryConsequent()
    }
    return { build, builds: () => builds }
  }

  it('boots in one call when the template store is unavailable for 60 s, then available', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] })
    const store = storeDownFor(60_000)
    const { warnings, log } = recordingLog()

    const consequent = await settle(bootConsequent({ build: store.build, log }))

    // Waits of 1, 2, 4, 8, 8, ... s: attempt 11 starts at 63 s, past the stall.
    expect(store.builds()).toBe(11)
    expect(warnings).toHaveLength(10)
    expect(await consequent.fetch('template', 'seed-invite-sent-v1')).toBeTruthy()
  })

  it('throws the last error when the template store is unavailable past the deadline', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] })
    const store = storeDownFor(120_000)
    const { warnings, log } = recordingLog()

    await expect(settle(bootConsequent({ build: store.build, log }))).rejects.toBeInstanceOf(TemplateStoreUnavailableError)

    expect(store.builds()).toBe(BOOT_ATTEMPTS)
    expect(warnings).toHaveLength(BOOT_ATTEMPTS - 1)
  })
})
