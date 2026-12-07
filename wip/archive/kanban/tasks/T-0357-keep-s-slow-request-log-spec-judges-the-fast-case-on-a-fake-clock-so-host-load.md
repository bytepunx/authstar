---
id: T-0357
type: task
nature: remediation
title: keep's slow-request-log spec judges the fast case on a fake clock, so host load cannot make a /fast request slow
status: done
parent: S-0086
owner: bytepunx
created: 2026-12-05T20:11:49Z
updated: 2026-12-07T00:31:20Z
transitions:
  - to: ready
    at: 2026-12-07T00:30:04Z
    by: agent-S-0086
  - to: in-progress
    at: 2026-12-07T00:30:04Z
    by: agent-S-0086
  - to: done
    at: 2026-12-07T00:31:20Z
    by: agent-S-0086
stream: S-0086
tags: [keep, tests]
touches: [keep/spec/behavior/slow-request-log.spec.ts]
usage:
  source: log
  seconds: 76
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 15
      output: 2432
      cache_read: 970706
      cache_write: 19802
      cost: 0.4012
---
# T-0357 keep's slow-request-log spec judges the fast case on a fake clock, so host load cannot make a /fast request slow

## Work

`keep/spec/behavior/slow-request-log.spec.ts` "logs nothing for a request under the threshold" times a real `app.inject` against `THRESHOLD_MS` 50 with the wall clock. Under host load the in-process request took longer than 50 ms and was logged as slow (I-0066, S-0054's close-out at 63bc167).

Make that case independent of wall-clock time:

- Run it on vitest fake timers that fake `setTimeout`, `clearTimeout`, and `Date` only (`vi.useFakeTimers({ toFake: [...] })`), leaving `setImmediate` and `process.nextTick` real so `app.inject` still completes. Restore real timers in `afterEach`.
- After the response, advance the fake clock past the threshold (`vi.advanceTimersByTime(THRESHOLD_MS * 2)`) instead of sleeping, to show the timer was cleared.
- Reproduce the cause: add a case whose request holds the thread on the real clock for longer than `THRESHOLD_MS` (a busy-wait in a hook of the test app or in the route) while the fake clock stands still, and show it logs nothing. That is the host load I-0066 saw, made deterministic.
- Keep the held-open case on real timers, or move it to the fake clock too if that stays readable; it asserts a line is logged, which host load cannot turn into a failure.

If the fake clock cannot drive Fastify's inject, fall back to the fix I-0066 names: a threshold for the fast case far above any in-process request, with the wait after it bounded so the spec stays fast. Say which was used in the task's notes.

`keep/src/lib/slow-request-log.ts` reads `Date.now()` and `setTimeout`, which the fake timers reach, so it needs no change. Waits for no task.

## Done when

- [ ] The fast case and the new host-load case pass on a fake clock, with no real sleep deciding the outcome
- [ ] The new case fails when the fast case's clock is real and the busy-wait passes `THRESHOLD_MS`, shown once by hand and noted
- [ ] `flai test keep/spec/behavior/slow-request-log.spec.ts` passes, and the spec passes ten runs in a row

## Notes
