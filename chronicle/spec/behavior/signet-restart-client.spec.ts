import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { signetv1, waitForRestart, type SecretsServiceClient, type WorkloadConnection } from '@bytepunx/signet-client'
import { waitForRestartDialingPerStream } from '../../src/lib/signet-restart-client.js'

// S-0099: does the restart wait keep reaching signet once the SVID it was
// dialed with expires?
//
// `@bytepunx/signet-client` 0.9.0's `dialWorkload` fetches one SVID per dial
// and never rotates it. These specs fake that dial: each dial's client opens
// fake gRPC streams, and once a dial's SVID is marked expired, every new
// stream on its client fails as signet's TLS handshake fails an expired
// client certificate ("bad certificate", as I-0077 saw on the write clients).
// A stream already open keeps working until its connection drops, as an
// established TLS connection does. The specs drive signet-client's real
// watch loop and lock state machine over these streams.

const NAMESPACE = 'authstar'
const SERVICE = 'chronicle'

class FakeGrpcStream extends EventEmitter {
  cancelled = false
  ended = false
  failed = false
  readonly writes: unknown[] = []

  cancel(): void {
    if (this.cancelled) return
    this.cancelled = true
    this.fail(Object.assign(new Error('1 CANCELLED: Cancelled on client'), { code: 1 }))
  }

  write(msg: unknown): boolean {
    this.writes.push(msg)
    this.emit('written', msg)
    return true
  }

  end(): void {
    if (this.ended) return
    this.ended = true
    // The fake server ends the lock stream on the client's half-close, so
    // that `Lock.release()` resolves (real signet does not: I-0039).
    queueMicrotask(() => this.emit('end'))
  }

  fail(err: Error): void {
    if (this.failed) return
    this.failed = true
    queueMicrotask(() => this.emit('error', err))
  }

  get live(): boolean {
    return !this.failed && !this.ended
  }
}

interface FakeDial {
  expired: boolean
  closed: boolean
  readonly watches: FakeGrpcStream[]
  readonly locks: FakeGrpcStream[]
}

function badCertificate(): Error {
  return Object.assign(new Error('14 UNAVAILABLE: Connection dropped: tls: bad certificate'), { code: 14 })
}

// A fake signet reached through a fake `dialWorkload`.
function fakeSignet() {
  const dials: FakeDial[] = []

  const dial = vi.fn(async (): Promise<WorkloadConnection> => {
    const d: FakeDial = { expired: false, closed: false, watches: [], locks: [] }
    dials.push(d)
    const client = {
      watchServiceBundle: () => {
        const stream = new FakeGrpcStream()
        d.watches.push(stream)
        if (d.expired) stream.fail(badCertificate())
        return stream
      },
      acquireRestartLock: () => {
        const stream = new FakeGrpcStream()
        d.locks.push(stream)
        if (d.expired) {
          stream.fail(badCertificate())
        } else {
          stream.once('written', () => queueMicrotask(() => stream.emit('data', {
            messageType: signetv1.AcquireRestartLockResponse_MessageType.MESSAGE_TYPE_ACQUIRED,
            position: 0,
            token: `lock-${dials.indexOf(d) + 1}`,
            expiresAt: undefined,
          })))
        }
        return stream
      },
    }
    return { client: client as unknown as SecretsServiceClient, close: () => { d.closed = true } }
  })

  return {
    dial,
    dials,
    // The SVID of every dial made so far expires.
    expireSVIDs: () => { for (const d of dials) d.expired = true },
    // Every open watch connection drops, as on a signet restart or a network blip.
    dropWatches: () => {
      for (const d of dials) for (const s of d.watches) if (s.live) s.fail(Object.assign(new Error('14 UNAVAILABLE: Connection dropped'), { code: 14 }))
    },
    // signet notifies every live watch stream of a bundle change.
    changeBundle: () => {
      for (const d of dials) {
        for (const s of d.watches) {
          if (s.live && !s.cancelled) {
            s.emit('data', { eventType: signetv1.WatchServiceBundleResponse_EventType.EVENT_TYPE_CHANGED, namespace: NAMESPACE, service: SERVICE })
          }
        }
      }
    },
  }
}

type Settled<T> = { state: 'pending' } | { state: 'resolved', value: T } | { state: 'rejected', err: unknown }

function track<T>(p: Promise<T>): { readonly settled: Settled<T> } {
  const t: { settled: Settled<T> } = { settled: { state: 'pending' } }
  p.then((value) => { t.settled = { state: 'resolved', value } }, (err) => { t.settled = { state: 'rejected', err } })
  return t
}

describe('signet restart wait after the SVID it was dialed with expires', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('finding: signet-client\'s waitForRestart on the startup client never sees a bundle change once its SVID has expired and its watch connection drops', async () => {
    const signet = fakeSignet()
    const startup = await signet.dial()
    const controller = new AbortController()
    const wait = track(waitForRestart(startup.client, NAMESPACE, SERVICE, 30, 0, { signal: controller.signal }))
    await vi.advanceTimersByTimeAsync(0)
    expect(signet.dials[0].watches).toHaveLength(1)

    signet.expireSVIDs()
    signet.dropWatches()
    // Every re-open over the next five minutes presents the expired SVID.
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(60_000)

    expect(wait.settled.state).toBe('pending')
    expect(signet.dial).toHaveBeenCalledTimes(1)
    const reopened = signet.dials[0].watches.slice(1)
    expect(reopened.length).toBeGreaterThan(1)
    expect(reopened.every((s) => s.failed)).toBe(true)

    controller.abort()
    await vi.advanceTimersByTimeAsync(0)
    expect(wait.settled.state).toBe('rejected')
  })

  it('through signet-restart-client, the same change acquires the restart lock: the watch and the lock each dial afresh', async () => {
    const signet = fakeSignet()
    const wait = track(waitForRestartDialingPerStream(signet.dial, NAMESPACE, SERVICE, 30, 0))
    await vi.advanceTimersByTimeAsync(0)
    expect(signet.dial).toHaveBeenCalledTimes(1)

    signet.expireSVIDs()
    signet.dropWatches()
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(0)

    expect(wait.settled.state).toBe('resolved')
    // Dial 1: the first watch; dial 2: the watch after the drop; dial 3: the lock.
    expect(signet.dial).toHaveBeenCalledTimes(3)
    expect(signet.dials[1].watches).toHaveLength(1)
    expect(signet.dials[2].locks).toHaveLength(1)
    expect(wait.settled.state === 'resolved' && wait.settled.value.token).toBe('lock-3')
  })

  it('closes each watch connection when its stream ends, and the last once the change is seen, but holds the lock connection until release', async () => {
    const signet = fakeSignet()
    const wait = track(waitForRestartDialingPerStream(signet.dial, NAMESPACE, SERVICE, 30, 0))
    await vi.advanceTimersByTimeAsync(0)
    signet.dropWatches()
    await vi.advanceTimersByTimeAsync(0)
    expect(signet.dials[0].closed).toBe(true)

    await vi.advanceTimersByTimeAsync(1_000)
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(0)
    expect(wait.settled.state).toBe('resolved')
    expect(signet.dials[1].closed).toBe(true)
    expect(signet.dials[1].watches[0].cancelled).toBe(true)
    expect(signet.dials[2].closed).toBe(false)

    if (wait.settled.state !== 'resolved') throw new Error('unreachable')
    await wait.settled.value.release()
    expect(signet.dials[2].locks[0].ended).toBe(true)
    expect(signet.dials[2].closed).toBe(true)
  })

  it('close() closes the lock connection without waiting for a release, as restartForBundleChange\'s closeSignet does after a release that timed out', async () => {
    const signet = fakeSignet()
    const wait = track(waitForRestartDialingPerStream(signet.dial, NAMESPACE, SERVICE, 30, 0))
    await vi.advanceTimersByTimeAsync(0)
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(0)
    if (wait.settled.state !== 'resolved') throw new Error('lock not acquired')
    expect(signet.dials[1].closed).toBe(false)

    wait.settled.value.close()
    expect(signet.dials[1].closed).toBe(true)
  })

  it('retries a dial that fails, as the watch loop retries any open that fails', async () => {
    const signet = fakeSignet()
    const realDial = signet.dial.getMockImplementation()!
    signet.dial.mockImplementationOnce(async () => { throw new Error('no identity issued') })
    signet.dial.mockImplementation(realDial)
    const wait = track(waitForRestartDialingPerStream(signet.dial, NAMESPACE, SERVICE, 30, 0))
    await vi.advanceTimersByTimeAsync(1_000)
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(0)
    expect(wait.settled.state).toBe('resolved')
  })

  it('debounces: changes within the debounce acquire the lock once, after the last of them', async () => {
    const signet = fakeSignet()
    const wait = track(waitForRestartDialingPerStream(signet.dial, NAMESPACE, SERVICE, 30, 10_000))
    await vi.advanceTimersByTimeAsync(0)
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(6_000)
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(6_000)
    expect(wait.settled.state).toBe('pending')
    expect(signet.dial).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(4_000)
    expect(wait.settled.state).toBe('resolved')
    expect(signet.dial).toHaveBeenCalledTimes(2)
  })

  it('rejects on abort before a change, cancelling the watch stream and closing its connection', async () => {
    const signet = fakeSignet()
    const controller = new AbortController()
    const wait = track(waitForRestartDialingPerStream(signet.dial, NAMESPACE, SERVICE, 30, 0, { signal: controller.signal }))
    await vi.advanceTimersByTimeAsync(0)
    controller.abort(new Error('shutdown signal received'))
    await vi.advanceTimersByTimeAsync(0)
    expect(wait.settled.state).toBe('rejected')
    expect(signet.dials[0].watches[0].cancelled).toBe(true)
    expect(signet.dials[0].closed).toBe(true)
    expect(signet.dial).toHaveBeenCalledTimes(1)
  })

  it('closes the lock connection when the lock cannot be acquired', async () => {
    const signet = fakeSignet()
    const wait = track(waitForRestartDialingPerStream(signet.dial, NAMESPACE, SERVICE, 30, 0))
    await vi.advanceTimersByTimeAsync(0)
    // The lock's dial gets an SVID signet refuses.
    const realDial = signet.dial.getMockImplementation()!
    signet.dial.mockImplementationOnce(async () => {
      const conn = await realDial()
      signet.dials[signet.dials.length - 1].expired = true
      return conn
    })
    signet.changeBundle()
    await vi.advanceTimersByTimeAsync(0)
    expect(wait.settled.state).toBe('rejected')
    expect(signet.dials[1].closed).toBe(true)
  })
})
