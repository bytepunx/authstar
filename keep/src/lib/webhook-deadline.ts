import { AsyncLocalStorage } from 'node:async_hooks'

// I-0068: S-0061's bound (`bounded-handle.ts`) wraps each `consequent.handle`
// alone, and starts its timer when the call is made. The webhook's other
// awaits, its finds and fetches, the Stripe call, and its publishes, have no
// bound, so a Stripe webhook could still run past portcullis's 30 s client
// timeout, which answers 502 and leaves nothing in keep's log to say where it
// waited. The whole request now runs under one deadline, started when the
// request arrived. The work names each step before it awaits it; when the
// deadline passes first, the request rejects with `WebhookDeadlineError`
// naming the step it was waiting on, so the webhook answers 500, Stripe
// redelivers, and the log names the cause. The work itself is abandoned, not
// cancelled, as `bounded-handle.ts` abandons a call.

/**
 * How long a Stripe webhook request may run, in milliseconds, from when it
 * arrived: above the 10 s bound on each consequent call and each Stripe call,
 * so one slow call fails on its own bound first, and under portcullis's 30 s
 * client timeout, so keep answers before portcullis gives up with a 502.
 */
export const WEBHOOK_DEADLINE_MS = 20_000

/** The step a request is on before its work names one. */
export const FIRST_STEP = 'start'

/** A webhook request that passed its deadline while waiting on `step`, and was abandoned. */
export class WebhookDeadlineError extends Error {
  readonly step: string
  readonly deadlineMs: number

  constructor(step: string, deadlineMs: number) {
    // A static message: the step is a field, and nothing the event carries is.
    super('stripe webhook passed its deadline')
    this.name = 'WebhookDeadlineError'
    this.step = step
    this.deadlineMs = deadlineMs
  }
}

interface Steps {
  current: string
}

// The steps of the request whose work is running, so the webhook's helpers can
// name their step without each being handed a recorder.
const running = new AsyncLocalStorage<Steps>()

/** Names the step the current webhook request is about to await; a no-op outside `runWithin`. */
export function atStep(step: string): void {
  const steps = running.getStore()
  if (steps) steps.current = step
}

/**
 * Runs `work` under a deadline of `deadlineMs` counted from `elapsedMs` ago,
 * when the request arrived. Resolves or rejects as `work` does when it settles
 * first; otherwise rejects with `WebhookDeadlineError` naming the step `work`
 * last named with `atStep`. Work that settles after the deadline is ignored,
 * its rejection included.
 */
export function runWithin<T>(deadlineMs: number, work: () => Promise<T>, elapsedMs = 0): Promise<T> {
  const steps: Steps = { current: FIRST_STEP }
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new WebhookDeadlineError(steps.current, deadlineMs)), Math.max(0, deadlineMs - elapsedMs))
    // Abandoned work must not hold the process open.
    timer.unref()
    // `then` handles the rejection of work settled late, so it is never
    // unhandled; a promise settles once, so its result is dropped.
    running.run(steps, () => Promise.resolve().then(work)).then(
      (result) => {
        clearTimeout(timer)
        resolve(result)
      },
      (err: unknown) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}
