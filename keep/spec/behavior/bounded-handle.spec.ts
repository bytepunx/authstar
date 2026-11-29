import { describe, expect, it } from 'vitest'
import { ConsequentCallTimeoutError, handleWithin } from '../../src/lib/bounded-handle.js'
import { createConsequentSequenceProvider } from '../../src/lib/consequent-sequence-provider.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'

// Behavior tier, I-0056/I-0059: a consequent call on the webhook path waits
// at most its bound, then rejects naming the actor and command, so a call
// that never settles cannot hang a request.

type Handle = ConsequentApi['handle']

function fakeConsequent(handle: Handle): ConsequentApi {
  return { handle } as unknown as ConsequentApi
}

const never: Handle = () => new Promise(() => {})

describe('handleWithin', () => {
  it('passes a call that settles through, with its result', async () => {
    const result = [{ state: { value: 1 } }]
    const consequent = fakeConsequent(async () => result as never)
    await expect(handleWithin(consequent, 50, 'k', 'stripeEvent.record', {})).resolves.toBe(result)
  })

  it('passes a call that rejects through, with its error', async () => {
    const consequent = fakeConsequent(async () => { throw new Error('store down') })
    await expect(handleWithin(consequent, 50, 'k', 'stripeEvent.record', {})).rejects.toThrow('store down')
  })

  it('rejects a call that never settles at the bound, naming the actor type and command but not the key', async () => {
    const started = Date.now()
    const err = await handleWithin(fakeConsequent(never), 50, 'acme:evt_secret', 'stripeEvent.record', { tenant: 'acme' })
      .then(() => undefined, (e: unknown) => e)
    expect(Date.now() - started).toBeGreaterThanOrEqual(45)
    expect(err).toBeInstanceOf(ConsequentCallTimeoutError)
    const timeout = err as ConsequentCallTimeoutError
    expect(timeout.actorType).toBe('stripeEvent')
    expect(timeout.command).toBe('stripeEvent.record')
    expect(timeout.timeoutMs).toBe(50)
    expect(timeout.message).not.toContain('acme')
    expect(timeout.message).not.toContain('evt_secret')
  })
})

describe('the consequent sequence provider, bounded', () => {
  it('rejects a hung increment and releases its key, so the next increment for that scope runs', async () => {
    let calls = 0
    const consequent = fakeConsequent(async () => {
      calls += 1
      if (calls === 1) return new Promise(() => {}) as never
      return [{ state: { value: 7 } }] as never
    })
    const sequences = createConsequentSequenceProvider(consequent, { timeoutMs: 50 })
    const scope = { account: 'acct_1' }

    await expect(sequences.next('acme', scope)).rejects.toBeInstanceOf(ConsequentCallTimeoutError)
    await expect(sequences.next('acme', scope)).resolves.toBe(7)
  })
})
