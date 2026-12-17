---
id: T-0513
type: task
nature: remediation
title: keep's slow-request-log spec judges the held-open case on a fake clock, so the open line's elapsed time cannot fall under the threshold
status: done
parent: S-0125
owner: bytepunx
created: 2026-12-16T03:25:51Z
updated: 2026-12-17T20:33:12Z
transitions:
  - to: ready
    at: 2026-12-17T20:31:25Z
    by: agent-S-0125
  - to: in-progress
    at: 2026-12-17T20:31:26Z
    by: agent-S-0125
  - to: done
    at: 2026-12-17T20:33:12Z
    by: agent-S-0125
stream: S-0125
tags: [keep, tests]
touches: [keep/spec/behavior/slow-request-log.spec.ts]
usage:
  source: log
  seconds: 106
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 23
      output: 3639
      cache_read: 1171693
      cache_write: 44785
      cost: 0.6655
---
# T-0513 keep's slow-request-log spec judges the held-open case on a fake clock, so the open line's elapsed time cannot fall under the threshold

## Work

I-0096: the held-open case in `keep/spec/behavior/slow-request-log.spec.ts` runs on the real clock. Its line measured `elapsed_ms` 49 against `THRESHOLD_MS` 50. Node times the slow-request timer from the event loop's cached millisecond time. `started` is a later `Date.now()`. So the timer can fire a millisecond or more short of the threshold by `Date.now()`.

- Move the held-open case onto the spec's `useFakeClock()` (fakes `setTimeout`, `clearTimeout`, `Date`), after `app.ready()`. Start the inject, wait until the slow-request timer is scheduled, then advance the fake clock by `THRESHOLD_MS` with `vi.advanceTimersByTimeAsync`. Fastify's `inject` runs on `setImmediate`, which stays real (D-0149). Assert one `open` line whose `elapsed_ms` equals `THRESHOLD_MS`. Keep the case's other assertions: route, method, level, component, threshold, no identifier or query, once per request after `release()`.
- Add a case that reproduces I-0096's cause without load. Fake `setTimeout` and `clearTimeout` only, leaving `Date` real, advance by `THRESHOLD_MS`, and show the open line's `elapsed_ms` is under `THRESHOLD_MS`.
- Update the spec's header comment to name I-0096 next to I-0066.
- Leave `keep/src/lib/slow-request-log.ts` unchanged.

First layer: it waits for no task.

## Done when

- The held-open case runs on the fake clock and asserts `elapsed_ms` equals `THRESHOLD_MS`.
- A case with a real `Date` and a fake `setTimeout` shows the open line's `elapsed_ms` under the threshold.
- The spec passes 20 runs in a row, and `flai test keep/spec/behavior/slow-request-log.spec.ts` passes.
- `keep/src/lib/slow-request-log.ts` is unchanged.

## Notes
