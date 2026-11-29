import { afterEach, describe, expect, it, vi } from 'vitest'
import { createIdGenerator } from '../../src/lib/ids.js'

// Behavior tier for I-0033: a backward step of the wall clock, as an NTP
// correction makes, must not stop tower making ids. node-flakes 2.1.0 threw
// `NTP clock skew detected` on it; 2.1.1 holds its last time and keeps
// counting. tower's suite has no monotonic spec clock, so each case steps
// `Date.now` back itself and restores it after.

const STEP_BACK_MS = 5_000

afterEach(() => {
  vi.restoreAllMocks()
})

describe('id generation across a backward clock step', () => {
  it('makes a second account id after a 5 s backward step, sorting after the first', () => {
    const start = Date.now()
    const now = vi.spyOn(Date, 'now').mockReturnValue(start)
    const ids = createIdGenerator()

    const first = ids.nextAccountId()
    now.mockReturnValue(start - STEP_BACK_MS)
    const second = ids.nextAccountId()

    expect(second).not.toBe(first)
    expect(second > first).toBe(true)
  })
})
