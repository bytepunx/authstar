---
id: T-0496
type: task
nature: remediation
title: The operators guide and the overview say how portcullis picks up a pushed config, and which log lines show a push it missed
status: done
parent: S-0118
owner: bytepunx
created: 2026-12-16T02:44:01Z
updated: 2026-12-17T10:03:39Z
transitions:
  - to: ready
    at: 2026-12-17T10:02:03Z
    by: agent-S-0118
  - to: in-progress
    at: 2026-12-17T10:02:03Z
    by: agent-S-0118
  - to: done
    at: 2026-12-17T10:03:39Z
    by: agent-S-0118
stream: S-0118
tags: [portcullis, signet]
touches: [docs/operators/install.md, design/system/overview.md, design/tech/tech-stack.md]
after: [T-0495]
usage:
  source: log
  seconds: 96
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 22
      output: 145
      cache_read: 2374166
      cache_write: 17078
      cost: 0.9682
---
# T-0496 The operators guide and the overview say how portcullis picks up a pushed config, and which log lines show a push it missed

## Work

`docs/operators/install.md` says that tower and portcullis each restart once to load what tower wrote, and which lines each logs. Extend that passage, or add a short one beside it:

- A config a consumer pushes with `signet bundle push --config-path` reaches a running portcullis the same way. portcullis restarts inside its container within the watch's debounce, so the consumer needs no rollout.
- The watch lines T-0493 adds, in order, and what it means when a line is missing. An operator can then tell a push the watch never saw from one it saw and did not apply.

In `design/system/overview.md`, correct the Service identity row if T-0495 found that portcullis's channel does not renew its SVID, or changed how portcullis dials its watch. If T-0495 found another cause, leave the row as it is.

Waits for T-0495, whose cause and fix these documents describe.

## Done when

- `docs/operators/install.md` names the watch lines and the consumer push.
- `design/system/overview.md` matches what T-0495 found.
- `flai check --strict` and the markdown lint pass on both files.

## Notes
