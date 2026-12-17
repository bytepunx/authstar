import { afterEach, describe, expect, it } from 'vitest'
import { queue, type HashQueue } from 'haberdasher'

// I-0059: consequent runs each actor's commands through haberdasher's hash
// queue. In 2.0.0 a task that rejected or threw never settled the promise
// `add` returned, so a failed command hung its caller with nothing logged.
// Each case is bounded so that a regression fails here rather than hanging.

const SETTLE_WITHIN_MS = 1_000

function settleWithin<T>(promise: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`hash queue task did not settle its caller within ${SETTLE_WITHIN_MS} ms (I-0059)`)),
      SETTLE_WITHIN_MS,
    )
    promise.then(
      (value) => { clearTimeout(timer); resolve(value) },
      (err: unknown) => { clearTimeout(timer); reject(err) },
    )
  })
}

describe('haberdasher hash queue (I-0059)', () => {
  let hashQueue: HashQueue | undefined

  afterEach(() => {
    hashQueue?.stop()
    hashQueue = undefined
  })

  it('rejects the caller with the error of a task that rejects', async () => {
    hashQueue = queue.create()
    const failure = new Error('apply failed')

    await expect(settleWithin(hashQueue.add('template-1', () => Promise.reject(failure)))).rejects.toBe(failure)
  })

  it('rejects the caller with the error of a task that throws', async () => {
    hashQueue = queue.create()
    const failure = new Error('apply threw')

    await expect(settleWithin(hashQueue.add('template-2', () => { throw failure }))).rejects.toBe(failure)
  })

  it('runs the next task for the same id after one fails', async () => {
    hashQueue = queue.create()
    const failed = hashQueue.add('template-3', () => Promise.reject(new Error('first command failed')))
    const next = hashQueue.add('template-3', () => Promise.resolve('second command ran'))

    await expect(settleWithin(failed)).rejects.toThrow('first command failed')
    await expect(settleWithin(next)).resolves.toBe('second command ran')
  })
})
