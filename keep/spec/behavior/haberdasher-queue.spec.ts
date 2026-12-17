import initialize from 'consequent'
import { queue } from 'haberdasher'
import { afterEach, describe, expect, it } from 'vitest'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'
import createMemoryAdapters from '../lib/memory-adapters.js'

// Behavior tier, I-0059: haberdasher 2.0.0's hash queue, which runs
// consequent's commands, caught a task's rejection without settling its
// caller, so `consequent.handle()` stayed pending for good and nothing was
// logged. 2.0.1 rejects the caller with the task's error. Each case races a
// short bound, so a regression fails fast instead of hanging the suite.

const BOUND_MS = 500

class Unsettled extends Error {
  constructor() {
    super(`promise did not settle within ${BOUND_MS} ms (I-0059)`)
  }
}

function settleWithin<T>(promise: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  const bound = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Unsettled()), BOUND_MS)
  })
  return Promise.race([promise, bound]).finally(() => clearTimeout(timer))
}

describe('haberdasher hash queue (I-0059)', () => {
  let hashQueue: ReturnType<typeof queue.create> | undefined

  afterEach(() => {
    hashQueue?.stop()
    hashQueue = undefined
  })

  it('rejects the caller with the error of a task that rejects', async () => {
    hashQueue = queue.create(2)
    const failure = new Error('store down')
    await expect(settleWithin(hashQueue.add('acme', () => Promise.reject(failure)))).rejects.toBe(failure)
  })

  it('rejects the caller with the error of an async task that throws', async () => {
    hashQueue = queue.create(2)
    const failure = new Error('handler threw')
    const task = async () => {
      throw failure
    }
    await expect(settleWithin(hashQueue.add('acme', task))).rejects.toBe(failure)
  })

  it('runs the next task for the same id after one fails', async () => {
    hashQueue = queue.create(2)
    const failed = hashQueue.add('acme', () => Promise.reject(new Error('first fails')))
    const next = hashQueue.add('acme', async () => 'served')
    await expect(settleWithin(failed)).rejects.toThrow('first fails')
    await expect(settleWithin(next)).resolves.toBe('served')
  })
})

// A command whose event apply throws: consequent applies the command's events
// inside the queue's task, so the throw rejects that task. On 2.0.0 the
// `handle()` call never settled; on 2.0.1 it rejects with the apply's error.
function failingApplyActor() {
  return {
    actor: { namespace: 'keep-spec', type: 'brittle' },
    state: { id: '' },
    commands: {
      break: (_state: unknown, command: { id: string }) => ({ type: 'brittle.broken', id: command.id }),
    },
    events: {
      broken: () => {
        throw new Error('apply threw')
      },
    },
  }
}

async function buildFailingApplyConsequent(): Promise<ConsequentApi> {
  const adapters = createMemoryAdapters()
  return initialize({
    actors: [failingApplyActor()],
    actorStore: adapters.actorStore,
    actorCache: adapters.actorCache,
    eventStore: adapters.eventStore,
    eventCache: adapters.eventCache,
    searchAdapter: adapters.searchAdapter,
    logging: { level: 'none' },
  } as unknown as Parameters<typeof initialize>[0]) as unknown as Promise<ConsequentApi>
}

describe('consequent.handle over the hash queue (I-0059)', () => {
  it('rejects when an event apply throws, rather than hanging', async () => {
    const consequent = await buildFailingApplyConsequent()
    await expect(settleWithin(consequent.handle('b1', 'brittle.break', { id: 'b1' }))).rejects.toThrow('apply threw')
  })
})
