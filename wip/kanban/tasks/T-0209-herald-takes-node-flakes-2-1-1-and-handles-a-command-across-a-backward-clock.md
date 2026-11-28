---
id: T-0209
type: task
nature: remediation
title: herald takes node-flakes 2.1.1 and handles a command across a backward clock step
status: backlog
parent: S-0034
owner: bytepunx
created: 2026-11-27T23:54:18Z
updated: 2026-11-27T23:54:18Z
transitions: []
stream: S-0034
tags: [herald]
touches: [herald/package.json, herald/package-lock.json, herald/spec/behavior/clock-skew.spec.ts, herald/TESTING.md]
---
# T-0209 herald takes node-flakes 2.1.1 and handles a command across a backward clock step

## Work

Move herald onto the `node-flakes` release that holds its last time on a backward clock step instead of throwing `NTP clock skew detected` (I-0033). The plan assumes that release is 2.1.1, published from `arobson/node-flakes` outside this repository, as the plan's thread on S-0034 asks; read the thread for the version the operator confirmed before you start.

- Raise `node-flakes` in `herald/package.json` to `^2.1.1`, and refresh `herald/package-lock.json` with the project's install script, so that both herald's own `node_modules/node-flakes` and the copy consequent 2.0.1 resolves through its `^2.1.0` range are 2.1.1. No nested `node-flakes` 2.1.0 may stay in the lockfile.
- Rewrite the first case of `herald/spec/behavior/clock-skew.spec.ts`. It now asserts that the raw clock stepping back throws; it must assert instead that two commands handled across a 5 s backward step both succeed and that the second event's id still sorts after the first. Run it once on 2.1.0 to see it fail, so that it reproduces I-0033, and note that in this task's Notes.
- Rewrite the I-0018 section of `herald/TESTING.md` to say that node-flakes no longer throws on a backward step, and that `spec/lib/monotonic-clock.ts` stays only to keep ids ordered in specs that compare them.

This task waits for no other task. It waits on the operator's release, which is not a task.

## Done when

- `herald/package.json` asks for `node-flakes` `^2.1.1`, and `herald/package-lock.json` resolves every `node-flakes` to 2.1.1.
- `herald/spec/behavior/clock-skew.spec.ts` passes under `flai test herald/spec/behavior/clock-skew.spec.ts`, and its backward-step case failed on 2.1.0.
- `herald/TESTING.md` says what fixed the throw.

## Notes
