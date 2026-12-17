import type { ConsequentApi } from './consequent-types.js'

// I-0056: keep's first `checkout.session.completed` after a restart never
// answered, and logged nothing, so portcullis gave up with a 502. The leading
// hypothesis was I-0059: haberdasher 2.0.0's hash queue, which runs
// consequent's commands, dropped a task's rejection without settling its
// caller, so `consequent.handle()` could stay pending for good. haberdasher
// 2.0.1 fixes I-0059: a rejecting task now rejects its caller. The bound stays
// as a defence against any other call that never settles. Each call on the
// webhook path waits at most a bound, then rejects with `ConsequentCallTimeoutError`:
// the webhook answers 500, fastify logs the error once, and Stripe
// redelivers. The call itself is abandoned, not cancelled.

/** How long a consequent call on the webhook path may run, in milliseconds. */
export const CONSEQUENT_CALL_TIMEOUT_MS = 10_000

/** A consequent call that did not settle within its bound and was abandoned. */
export class ConsequentCallTimeoutError extends Error {
  readonly actorType: string
  readonly command: string
  readonly timeoutMs: number

  constructor(command: string, timeoutMs: number) {
    // A static message: the actor and command are fields, and the key and
    // payload, which can name a tenant or customer, are never carried.
    super('consequent call timed out and was abandoned')
    this.name = 'ConsequentCallTimeoutError'
    this.actorType = command.split('.')[0] ?? command
    this.command = command
    this.timeoutMs = timeoutMs
  }
}

type HandleResult = Awaited<ReturnType<ConsequentApi['handle']>>
type HandlePayload = Parameters<ConsequentApi['handle']>[2]

/** Calls `consequent.handle`, rejecting with `ConsequentCallTimeoutError` when it has not settled within `timeoutMs`. */
export function handleWithin(
  consequent: ConsequentApi,
  timeoutMs: number,
  key: string,
  command: string,
  payload: HandlePayload,
): Promise<HandleResult> {
  return new Promise<HandleResult>((resolve, reject) => {
    const timer = setTimeout(() => reject(new ConsequentCallTimeoutError(command, timeoutMs)), timeoutMs)
    // An abandoned call must not hold the process open.
    timer.unref()
    consequent.handle(key, command, payload).then(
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
