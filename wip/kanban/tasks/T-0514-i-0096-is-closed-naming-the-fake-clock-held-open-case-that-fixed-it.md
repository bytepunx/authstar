---
id: T-0514
type: task
nature: remediation
title: I-0096 is closed, naming the fake-clock held-open case that fixed it
status: backlog
parent: S-0125
owner: bytepunx
created: 2026-12-16T03:25:58Z
updated: 2026-12-16T03:25:58Z
transitions: []
stream: S-0125
tags: [keep, tests]
touches: [design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md, design/issues/summary.md]
after: [T-0513]
---
# T-0514 I-0096 is closed, naming the fake-clock held-open case that fixed it

## Work

Close I-0096 with `flai issue close I-0096 --reason`. The reason names T-0513's commit and what it changed. The held-open case of `keep/spec/behavior/slow-request-log.spec.ts` now runs on fake timers for `setTimeout`, `clearTimeout`, and `Date`, so its timer and its `elapsed_ms` read one clock. A case with a real `Date` reproduces the 49 ms line. `flai issue close` rewrites the issue file and `design/issues/summary.md`.

It waits for T-0513, because the reason names that task's commit and the cases it added.

## Done when

- I-0096's status is closed, and its reason names T-0513's commit and the fake-clock held-open case.
- `design/issues/summary.md` no longer lists I-0096 as open.
- `flai check --strict` passes.

## Notes
