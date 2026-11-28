---
id: T-0214
type: task
nature: remediation
title: lookout takes node-flakes 2.1.1 and makes event ids across a backward clock step
status: backlog
parent: S-0034
owner: bytepunx
created: 2026-11-27T23:54:59Z
updated: 2026-11-27T23:54:59Z
transitions: []
stream: S-0034
tags: [lookout]
touches: [lookout/package.json, lookout/package-lock.json, lookout/spec/unit/clock-skew.spec.ts]
---
# T-0214 lookout takes node-flakes 2.1.1 and makes event ids across a backward clock step

## Work

lookout calls `node-flakes` directly too: `src/lib/build-app.ts` decorates the app with `nextEventId`, a `getBase62Provider()`, so a backward clock step makes lookout throw on every event it takes in, the same exposure I-0033 names for herald, keep, and tower. Move it onto the release that holds its last time instead. The plan assumes that release is 2.1.1, published from `arobson/node-flakes` outside this repository, and that lookout is in scope, as the plan's thread on S-0034 asks; read the thread before you start, and cancel nothing yourself if the operator leaves lookout out: say so on the thread.

- Raise `node-flakes` in `lookout/package.json` to `^2.1.1`, and refresh `lookout/package-lock.json` with the project's install script, so that it resolves `node-flakes` 2.1.1.
- Add `lookout/spec/unit/clock-skew.spec.ts`. It steps `Date.now` back by 5 s and restores it after each case, and asserts that a `getBase62Provider()` makes a second id after the step, different from and sorting after the first. Run it once on 2.1.0 to see it fail, so that it reproduces I-0033, and note that in this task's Notes.

This task waits for no other task. It waits on the operator's release, which is not a task.

## Done when

- `lookout/package.json` asks for `node-flakes` `^2.1.1`, and `lookout/package-lock.json` resolves it to 2.1.1.
- `lookout/spec/unit/clock-skew.spec.ts` passes under `flai test lookout/spec/unit/clock-skew.spec.ts`, and failed on 2.1.0.

## Notes
