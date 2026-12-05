import { afterEach, describe, expect, it, vi } from 'vitest'
import { FIRST_STEP, WEBHOOK_DEADLINE_MS, WebhookDeadlineError, atStep, runWithin } from '../../src/lib/webhook-deadline.js'

// Behavior tier, I-0068: a Stripe webhook request runs under one deadline,
// counted from when it arrived, and one that passes it rejects naming the step
// its work last named.

describe('webhook deadline', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('defaults to 20 s: above the 10 s per-call bound and under portcullis\'s 30 s', () => {
    expect(WEBHOOK_DEADLINE_MS).toBe(20_000)
  })

  it('resolves and rejects as the work does when it settles in time', async () => {
    await expect(runWithin(1000, async () => 'answered')).resolves.toBe('answered')
    const failure = new Error('handler failed')
    await expect(runWithin(1000, async () => { throw failure })).rejects.toBe(failure)
  })

  it('rejects at the deadline naming the step the work last named', async () => {
    const work = async () => {
      atStep('consequent.fetch stripeEvent')
      await Promise.resolve()
      atStep('entitlements.publish entitlement.converted-to-paid')
      return new Promise<never>(() => {})
    }

    const started = Date.now()
    const err = await runWithin(50, work).then(() => undefined, (e: unknown) => e)

    expect(err).toBeInstanceOf(WebhookDeadlineError)
    expect((err as WebhookDeadlineError).step).toBe('entitlements.publish entitlement.converted-to-paid')
    expect((err as WebhookDeadlineError).deadlineMs).toBe(50)
    expect((err as WebhookDeadlineError).message).toBe('stripe webhook passed its deadline')
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('names the first step when the work named none', async () => {
    const err = await runWithin(10, () => new Promise<never>(() => {})).then(() => undefined, (e: unknown) => e)
    expect((err as WebhookDeadlineError).step).toBe(FIRST_STEP)
  })

  it('counts the deadline from when the request arrived', async () => {
    const started = Date.now()
    const err = await runWithin(5_000, () => new Promise<never>(() => {}), 4_950).then(() => undefined, (e: unknown) => e)
    expect(err).toBeInstanceOf(WebhookDeadlineError)
    expect((err as WebhookDeadlineError).deadlineMs).toBe(5_000)
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('keeps each request\'s step its own', async () => {
    let releaseA: () => void = () => {}
    const a = runWithin(50, async () => {
      atStep('step a')
      await new Promise<void>((resolve) => { releaseA = resolve })
      return new Promise<never>(() => {})
    })
    const b = runWithin(50, async () => {
      atStep('step b')
      releaseA()
      return new Promise<never>(() => {})
    })
    const [errA, errB] = await Promise.all([a.catch((e: unknown) => e), b.catch((e: unknown) => e)])
    expect((errA as WebhookDeadlineError).step).toBe('step a')
    expect((errB as WebhookDeadlineError).step).toBe('step b')
  })

  it('does not hold the process open while abandoned work waits', async () => {
    const unref = vi.fn()
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation((() => ({ unref })) as never)
    void runWithin(1000, () => new Promise<never>(() => {})).catch(() => {})
    expect(setTimeoutSpy).toHaveBeenCalledOnce()
    expect(unref).toHaveBeenCalledOnce()
  })

  it('ignores work that settles after the deadline, its rejection included', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    try {
      let failLate: (err: Error) => void = () => {}
      const late = new Promise<never>((_, reject) => { failLate = reject })
      const err = await runWithin(10, () => late).then(() => undefined, (e: unknown) => e)
      expect(err).toBeInstanceOf(WebhookDeadlineError)

      failLate(new Error('abandoned call failed late'))
      await new Promise((resolve) => setImmediate(resolve))
      await new Promise((resolve) => setImmediate(resolve))
      expect(unhandled).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })
})
