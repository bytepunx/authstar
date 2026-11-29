import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBase62Provider } from 'node-flakes'

// Unit tier: node-flakes' id provider alone, as build-app.ts decorates the
// app with it (`nextEventId`). Reproduces I-0033: node-flakes 2.1.0 threw
// `NTP clock skew detected` once Date.now() read earlier than its last id,
// so a backward wall-clock step failed every event lookout took in until the
// clock caught up. 2.1.1 holds its last time and keeps counting instead.

const STEP_BACK_MS = 5_000

describe('nextEventId across a backward wall-clock step (I-0033)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('makes a second id after the clock steps back 5 s, different from and sorting after the first', () => {
    const start = Date.now()
    const now = vi.spyOn(Date, 'now').mockReturnValue(start)
    const nextEventId = getBase62Provider()

    const first = nextEventId()
    now.mockReturnValue(start - STEP_BACK_MS)
    const second = nextEventId()

    expect(second).not.toBe(first)
    expect(second > first).toBe(true)
  })
})
