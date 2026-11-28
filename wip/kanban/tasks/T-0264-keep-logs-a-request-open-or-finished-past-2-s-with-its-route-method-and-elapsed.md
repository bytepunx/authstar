---
id: T-0264
type: task
nature: remediation
title: Keep logs a request open or finished past 2 s with its route, method, and elapsed time, so the next stall names where it waits
status: backlog
parent: S-0061
owner: bytepunx
created: 2026-11-28T22:04:44Z
updated: 2026-11-28T22:04:44Z
transitions: []
stream: S-0061
tags: [keep]
touches: [keep/src/lib/slow-request-log.ts, keep/spec/behavior/slow-request-log.spec.ts, keep/src/lib/build-app.ts]
---
# T-0264 Keep logs a request open or finished past 2 s with its route, method, and elapsed time, so the next stall names where it waits

## Work

I-0056's log shows keep's "incoming request" for the webhook and nothing after, so it could not say where keep waited. Port S-0053's `tower/src/lib/slow-request-log.ts` to `keep/src/lib/slow-request-log.ts`: a request still open past 2 s, or one that finished over it, logs one warn `slow request` line with the route pattern, method, and elapsed time. Keep has no readiness check, so the line carries none. Register it in `keep/src/lib/build-app.ts`. Test it in `keep/spec/behavior/slow-request-log.spec.ts` with a route that waits, as tower's spec does.

This task waits for none: it shares no path with T-0263, and the fix task does not need it.

## Done when

- A request held open past 2 s logs one `slow request` warn line while it is still open, and a fast one logs none, in `keep/spec/behavior/slow-request-log.spec.ts`.
- `flai test keep/src/lib/slow-request-log.ts keep/src/lib/build-app.ts` passes.

## Notes
