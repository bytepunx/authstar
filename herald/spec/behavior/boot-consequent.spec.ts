import { describe, expect, it } from 'vitest'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import initialize from 'consequent'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { bootConsequent, BOOT_ATTEMPTS, BOOT_RETRY_DELAYS_MS } from '../../src/lib/boot-consequent.js'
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

  it('gives up after the bound with the last error when the store stays down', async () => {
    let builds = 0
    const build = () => { builds++; return droppedConnectionConsequent() }
    const { warnings, log } = recordingLog()
    const { slept, sleep } = recordingSleep()

    await expect(bootConsequent({ build, log, sleep })).rejects.toBeInstanceOf(TemplateStoreUnavailableError)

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

    await expect(bootConsequent({ build: droppedConnectionConsequent, log, sleep, attempts: 4, delaysMs: [10, 20] }))
      .rejects.toBeInstanceOf(TemplateStoreUnavailableError)

    expect(slept).toEqual([10, 20, 20])
  })

  it('stays well inside golden-path step 5\'s 120 s restart wait', () => {
    const waited = BOOT_RETRY_DELAYS_MS.slice(0, BOOT_ATTEMPTS - 1).reduce((a, b) => a + b, 0)
    expect(waited).toBeLessThanOrEqual(30_000)
  })
})
