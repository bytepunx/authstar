---
id: T-0264
type: task
nature: remediation
title: Keep logs a request open or finished past 2 s with its route, method, and elapsed time, so the next stall names where it waits
status: done
parent: S-0061
owner: bytepunx
created: 2026-11-28T22:04:44Z
updated: 2026-11-28T22:12:17Z
transitions:
  - to: ready
    at: 2026-11-28T22:09:17Z
    by: agent-S-0061
  - to: in-progress
    at: 2026-11-28T22:09:18Z
    by: agent-S-0061
  - to: done
    at: 2026-11-28T22:12:17Z
    by: agent-S-0061
stream: S-0061
tags: [keep]
touches: [keep/src/lib/slow-request-log.ts, keep/spec/behavior/slow-request-log.spec.ts, keep/src/lib/build-app.ts]
usage:
  source: log
  seconds: 179
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 2572
      cache_read: 896462
      cache_write: 11025
      cost: 0.3075
---
# T-0264 Keep logs a request open or finished past 2 s with its route, method, and elapsed time, so the next stall names where it waits

## Work

I-0056's log shows keep's "incoming request" for the webhook and nothing after, so it could not say where keep waited. Port S-0053's `tower/src/lib/slow-request-log.ts` to `keep/src/lib/slow-request-log.ts`: a request still open past 2 s, or one that finished over it, logs one warn `slow request` line with the route pattern, method, and elapsed time. Keep has no readiness check, so the line carries none. Register it in `keep/src/lib/build-app.ts`. Test it in `keep/spec/behavior/slow-request-log.spec.ts` with a route that waits, as tower's spec does.

This task waits for none: it shares no path with T-0263, and the fix task does not need it.

## Done when

- A request held open past 2 s logs one `slow request` warn line while it is still open, and a fast one logs none, in `keep/spec/behavior/slow-request-log.spec.ts`.
- `flai test keep/src/lib/slow-request-log.ts keep/src/lib/build-app.ts` passes.

## Notes
