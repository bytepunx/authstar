import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { monotonic, realNow } from '../lib/monotonic-clock.js'
import { uniqueSlug } from '../lib/unique.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'

// Reproduces I-0033 (first seen in specs as I-0018): node-flakes 2.1.0, the
// id generator consequent calls on every dispatch, threw `NTP clock skew
// detected` when the wall clock stepped back between two commands. 2.1.1
// holds its last time and keeps counting, so both commands succeed and their
// event ids stay k-ordered. The setup file's monotonic clock
// (spec/lib/monotonic-clock.ts) stays to keep ids ordered in specs that
// compare them.

function steppableClock() {
  let offset = 0
  return {
    now: () => realNow() + offset,
    stepBack: (ms: number) => { offset -= ms },
  }
}

async function createCommunicationType(consequent: ConsequentApi, tenant: string, type: string) {
  return consequent.handle(`${tenant}:${type}`, 'communicationType.create', {
    type, tenant, category: 'transactional', retentionDays: 7,
  })
}

function firstEventId(results: Awaited<ReturnType<ConsequentApi['handle']>>): string {
  const id = results[0]?.events?.[0]?.id
  expect(typeof id).toBe('string')
  return id as string
}

describe('clock skew between two commands (I-0033)', () => {
  let savedNow: () => number

  beforeEach(() => {
    savedNow = Date.now
  })

  afterEach(() => {
    Date.now = savedNow
  })

  it('handles both commands, with k-ordered event ids, when the raw clock steps back', async () => {
    const consequent = await buildInMemoryConsequent()
    const tenant = uniqueSlug('skew-raw')
    const clock = steppableClock()
    Date.now = clock.now

    const firstId = firstEventId(await createCommunicationType(consequent, tenant, 'first'))
    clock.stepBack(5_000)
    const secondId = firstEventId(await createCommunicationType(consequent, tenant, 'second'))

    expect(secondId).not.toBe(firstId)
    expect(secondId > firstId).toBe(true)
    const second = await consequent.fetch('communicationType', `${tenant}:second`)
    expect(second!.state.retentionDays).toBe(7)
  })

  it('handles both commands when the clock is kept monotonic', async () => {
    const consequent = await buildInMemoryConsequent()
    const tenant = uniqueSlug('skew-guarded')
    const clock = steppableClock()
    Date.now = monotonic(clock.now)

    await createCommunicationType(consequent, tenant, 'first')
    clock.stepBack(5_000)
    await createCommunicationType(consequent, tenant, 'second')

    const first = await consequent.fetch('communicationType', `${tenant}:first`)
    const second = await consequent.fetch('communicationType', `${tenant}:second`)
    expect(first!.state.retentionDays).toBe(7)
    expect(second!.state.retentionDays).toBe(7)
  })
})
