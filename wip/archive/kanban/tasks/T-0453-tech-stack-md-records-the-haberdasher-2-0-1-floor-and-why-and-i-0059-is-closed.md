---
id: T-0453
type: task
nature: remediation
title: tech-stack.md records the haberdasher 2.0.1 floor and why, and I-0059 is closed
status: done
parent: S-0109
owner: bytepunx
created: 2026-12-09T00:18:05Z
updated: 2026-12-17T04:11:00Z
transitions:
  - to: ready
    at: 2026-12-17T04:10:43Z
    by: agent-S-0109
  - to: in-progress
    at: 2026-12-17T04:10:43Z
    by: agent-S-0109
  - to: done
    at: 2026-12-17T04:11:00Z
    by: agent-S-0109
stream: S-0109
tags: [docs]
touches: [design/tech/tech-stack.md, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md, design/issues/summary.md]
after: [T-0449, T-0451, T-0452]
usage:
  source: log
  seconds: 17
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 1229
      cache_read: 464137
      cache_write: 10336
      cost: 0.1951
---
# T-0453 tech-stack.md records the haberdasher 2.0.1 floor and why, and I-0059 is closed

## Work

In `design/tech/tech-stack.md`, section "tower, keep, herald (Node — event-sourced services)", beside the `node-flakes` `^2.1.1` paragraph, say that herald, keep, and tower ask for `haberdasher` `^2.0.1`: 2.0.0's hash queue, which runs every consequent command, never settled a caller's promise when its task rejected (I-0059), and 2.0.1 rejects it with the task's error. Say that consequent's own `^2.0.0` range resolves the same version, so no lockfile may keep a nested 2.0.0. If the plan's thread chose a patch kept in this repository instead, say where the patch lives and when to drop it.

Then close the issue with `flai issue close I-0059 --reason`, saying what fixed it and naming the three specs.

Waits for T-0449, T-0451, and T-0452: the paragraph records the version their lockfiles resolve, and I-0059 is fixed only once all three services resolve it.

## Done when

- `design/tech/tech-stack.md` states the haberdasher floor, its reason, and I-0059.
- `flai issue show I-0059` reports it closed with a reason naming the fix.
- `flai check --strict` is clean.

## Notes
