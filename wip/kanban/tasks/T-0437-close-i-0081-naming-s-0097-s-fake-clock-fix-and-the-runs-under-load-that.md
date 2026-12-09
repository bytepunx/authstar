---
id: T-0437
type: task
nature: remediation
title: Close I-0081 naming S-0097's fake-clock fix and the runs under load that confirm it
status: backlog
parent: S-0104
owner: bytepunx
created: 2026-12-09T00:16:04Z
updated: 2026-12-09T00:16:04Z
transitions: []
stream: S-0104
tags: [tower, tests]
touches: [design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md]
after: [T-0436]
---
# T-0437 Close I-0081 naming S-0097's fake-clock fix and the runs under load that confirm it

## Work

Close I-0081 with `flai issue close I-0081 --reason "<reason>"`. The reason says what fixed it: S-0097's commit 93784043 judges the fast cases of `tower/spec/behavior/slow-request-log.spec.ts` on vitest fake timers, so a request's real duration under host load no longer counts. It names the real-clock `/loaded` case that reproduces the cause, the fake-clock case that shows the fix, the runs under load T-0436 recorded, and any case T-0436 moved.

This task waits for T-0436, because the reason cites what T-0436 found.

## Done when

- `flai issue close` has closed I-0081 with that reason, and the issue file shows status closed.

## Notes
