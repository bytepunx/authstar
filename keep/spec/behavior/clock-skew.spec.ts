import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getBase62Provider } from 'node-flakes'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { realNow } from '../lib/monotonic-clock.js'

// Reproduces I-0033 on keep's two id paths: a `node-flakes` provider, as
// `src/lib/ids.ts` builds one, and the generator consequent builds and calls
// on every dispatch (`enrichEvent`), which keep cannot inject. node-flakes
// 2.1.0 threw `NTP clock skew detected` on both when the wall clock stepped
// back; 2.1.1 holds its last time and keeps counting. Each case replaces the
// setup file's monotonic clock (spec/lib/monotonic-clock.ts) with the raw
// clock, so the step reaches node-flakes, and builds a fresh provider or
// consequent rather than using ids.ts's process-wide one.

function steppableClock() {
  let offset = 0
  return {
    now: () => realNow() + offset,
    stepBack: (ms: number) => { offset -= ms },
  }
}

describe('ids across a backward wall-clock step (I-0033)', () => {
  let savedNow: () => number

  beforeEach(() => {
    savedNow = Date.now
  })

  afterEach(() => {
    Date.now = savedNow
  })

  it('makes a second id after a 5 s backward step that sorts after the first', () => {
    const nextId = getBase62Provider()
    const clock = steppableClock()
    Date.now = clock.now

    const first = nextId()
    clock.stepBack(5_000)
    const second = nextId()

    expect(second).not.toBe(first)
    expect(second > first).toBe(true)
  })

  it('handles a command after a 5 s backward step, its event id sorting after the first', async () => {
    const consequent = await buildInMemoryConsequent()
    const clock = steppableClock()
    Date.now = clock.now

    const create = (id: string) => consequent.handle(id, 'trial.create', {
      id, tenant: 'acme', scope: { account: 'acct_1' }, grantedRoles: [], seatLimit: null, expiresAt: '2026-12-31T00:00:00.000Z',
    })

    const [before] = await create('trial_before')
    clock.stepBack(5_000)
    const [after] = await create('trial_after')

    expect(before.rejected).toBeFalsy()
    expect(after.rejected).toBeFalsy()
    const firstId = String(before.events?.[0]?.id)
    const secondId = String(after.events?.[0]?.id)
    expect(secondId).not.toBe(firstId)
    expect(secondId > firstId).toBe(true)
  })
})
