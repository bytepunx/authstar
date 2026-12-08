---
id: T-0414
type: task
nature: remediation
title: tower's slow-request-log spec judges the fast case on a fake clock, so host load cannot make a /fast request slow
status: done
parent: S-0097
owner: bytepunx
created: 2026-12-07T01:33:08Z
updated: 2026-12-07T23:11:32Z
transitions:
  - to: ready
    at: 2026-12-07T23:10:10Z
    by: agent-S-0097
  - to: in-progress
    at: 2026-12-07T23:10:10Z
    by: agent-S-0097
  - to: done
    at: 2026-12-07T23:11:32Z
    by: agent-S-0097
stream: S-0097
tags: [tower, tests]
touches: [tower/spec/behavior/slow-request-log.spec.ts]
usage:
  source: log
  seconds: 82
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 1259
      cache_read: 886931
      cache_write: 10805
      cost: 0.2891
---
# T-0414 tower's slow-request-log spec judges the fast case on a fake clock, so host load cannot make a /fast request slow

## Work

Give `tower/spec/behavior/slow-request-log.spec.ts` the fix S-0086 gave `keep/spec/behavior/slow-request-log.spec.ts` in commit 1846a027 on main (`git show 1846a027`), as TH-0149 asks.

- Run the case that logs nothing for a request under the threshold on vitest fake timers, faking `setTimeout`, `clearTimeout`, and `Date` only, so only the time the test advances counts. Fastify's `inject` completed with those three faked in keep.
- Add a route that busy-waits past the 50 ms threshold on the real clock. On the fake clock it logs nothing.
- Leave `tower/src/lib/slow-request-log.ts` unchanged: fake timers reach its `Date.now()` and `setTimeout`.
- If `inject` does not complete under fake timers in tower, fall back to a threshold far above any in-process request for the fast case, and say so in the story's narrative.

It waits for no other task.

## Done when

- The fast case runs on a fake clock.
- A case busy-waits past the threshold in real time, and nothing is logged as slow.
- The tower tier passes with `flai test tower/spec/behavior/slow-request-log.spec.ts`.

## Notes
