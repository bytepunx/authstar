import { afterEach, describe, expect, it } from 'vitest'
import { queue } from 'haberdasher'
import type { HashQueue } from 'haberdasher'

// Behavior tier for I-0059: consequent runs every command through
// haberdasher's hash queue. In 2.0.0 the queue's loop caught a task that
// rejected or threw and never settled the caller's promise, so a failed
// command hung its caller with nothing logged. 2.0.1 rejects the caller
// with the task's error. Each case races the queue against a short timer,
// so a regression fails at once instead of hanging the suite.

const SETTLE_MS = 500

function settleWithin<T>(promise: Promise<T>, ms = SETTLE_MS): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`hash queue task's promise did not settle within ${ms} ms (I-0059)`)),
      ms,
    )
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

let hashQueue: HashQueue | undefined

afterEach(() => {
  hashQueue?.stop()
  hashQueue = undefined
})

describe('haberdasher hash queue settles a failed task (I-0059)', () => {
  it('rejects the caller with the error of a task that rejects', async () => {
    hashQueue = queue.create(2)
    const failure = new Error('apply failed')

    const result = hashQueue.add('actor-1', () => Promise.reject(failure))

    await expect(settleWithin(result)).rejects.toBe(failure)
  })

  it('rejects the caller with the error of a task that throws', async () => {
    hashQueue = queue.create(2)
    const failure = new Error('handler threw')

    const result = hashQueue.add('actor-1', () => {
      throw failure
    })

    await expect(settleWithin(result)).rejects.toBe(failure)
  })

  it('runs the next task for the same id after one fails', async () => {
    hashQueue = queue.create(2)

    const failed = hashQueue.add('actor-1', () => Promise.reject(new Error('first fails')))
    const next = hashQueue.add('actor-1', () => Promise.resolve('second runs'))

    await expect(settleWithin(failed)).rejects.toThrow('first fails')
    await expect(settleWithin(next)).resolves.toBe('second runs')
  })
})
