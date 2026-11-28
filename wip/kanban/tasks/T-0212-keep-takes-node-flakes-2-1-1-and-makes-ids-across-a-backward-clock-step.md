---
id: T-0212
type: task
nature: remediation
title: keep takes node-flakes 2.1.1 and makes ids across a backward clock step
status: backlog
parent: S-0034
owner: bytepunx
created: 2026-11-27T23:54:49Z
updated: 2026-11-27T23:54:49Z
transitions: []
stream: S-0034
tags: [keep]
touches: [keep/package.json, keep/package-lock.json, keep/spec/behavior/clock-skew.spec.ts, keep/TESTING.md]
---
# T-0212 keep takes node-flakes 2.1.1 and makes ids across a backward clock step

## Work

Move keep onto the `node-flakes` release that holds its last time on a backward clock step instead of throwing `NTP clock skew detected` (I-0033). The plan assumes that release is 2.1.1, published from `arobson/node-flakes` outside this repository, as the plan's thread on S-0034 asks; read the thread for the version the operator confirmed before you start.

- Raise `node-flakes` in `keep/package.json` to `^2.1.1`, and refresh `keep/package-lock.json` with the project's install script, so that both keep's own `node_modules/node-flakes` and the copy consequent 2.0.1 resolves through its `^2.1.0` range are 2.1.1. No nested `node-flakes` 2.1.0 may stay in the lockfile.
- Rewrite `keep/spec/behavior/clock-skew.spec.ts`. Its first case now asserts that a provider throws when the raw clock steps back; it must assert instead that a provider built as `src/lib/ids.ts` builds it makes a second id after a 5 s backward step, different from and sorting after the first. Add a case that handles a keep command through the in-memory consequent across the same step, since consequent's own generator is what `enrichEvent` calls on every dispatch. Run both once on 2.1.0 to see them fail, so that they reproduce I-0033, and note that in this task's Notes.
- Rewrite the section "The spec clock is kept monotonic (I-0018)" of `keep/TESTING.md` to say that node-flakes no longer throws on a backward step, and that `spec/lib/monotonic-clock.ts` stays only to keep ids ordered in specs that compare them.

This task waits for no other task. It waits on the operator's release, which is not a task.

## Done when

- `keep/package.json` asks for `node-flakes` `^2.1.1`, and `keep/package-lock.json` resolves every `node-flakes` to 2.1.1.
- `keep/spec/behavior/clock-skew.spec.ts` passes under `flai test keep/spec/behavior/clock-skew.spec.ts`, and its backward-step cases failed on 2.1.0.
- `keep/TESTING.md` says what fixed the throw.

## Notes
