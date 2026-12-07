---
id: T-0379
type: task
nature: improvement
title: Prove on kluster that portcullis's signet restart keeps its container, and update the restart wait's description
status: done
parent: S-0084
owner: bytepunx
created: 2026-12-05T20:14:25Z
updated: 2026-12-06T09:08:48Z
transitions:
  - to: ready
    at: 2026-12-06T08:23:36Z
    by: agent-S-0084
  - to: in-progress
    at: 2026-12-06T08:23:36Z
    by: agent-S-0084
  - to: done
    at: 2026-12-06T09:08:48Z
    by: agent-S-0084
stream: S-0084
tags: [integration, portcullis, chronicle]
touches: [integration/scripts/lib.sh, integration/README.md]
after: [T-0373, T-0377]
usage:
  source: log
  seconds: 2712
  estimated: true
  priced_by: harness
  models:
    - model: claude-haiku-5-5
      input: 10
      output: 4598
      cache_read: 178270
      cache_write: 73349
      cost: 0.0133
    - model: claude-opus-5-5
      input: 226
      output: 44286
      cache_read: 21508708
      cache_write: 187717
      cost: 6.5947
---
# T-0379 Prove on kluster that portcullis's signet restart keeps its container, and update the restart wait's description

## Work

It waits for T-0373 and T-0377: it deploys and checks the images they change.

`wait_for_signet_restart` in `integration/scripts/lib.sh` ends portcullis's wait on a changed restart mark, since its container exits. Under the supervisor the mark stays the same, and the wait must end on `relisten_logged`, which needs the `listening on` line T-0377 writes.

- Deploy the story with `flai kluster deploy S-0084 --job` and run its checks with `flai checks run S-0084 --job`. The golden path's portcullis waits (steps 1 and 5 call `wait_for_signet_restart` for portcullis) must log `restarted in its container`, and portcullis's restart count must stay 0 with no `BackOff` event in the namespace. If no step sets off a portcullis restart (I-0061), set one off by changing portcullis's bundle, and record how in the story's Notes.
- Set off a chronicle restart the same way, and check that its count stays 0 and it logs `chronicle listening on` after its lock line.
- `integration/scripts/lib.sh`: rewrite the comments of `relisten_logged` and `wait_for_signet_restart` that say portcullis's container exits. Keep the marker path for a crash.
- `integration/README.md`: the restart-wait section names chronicle and portcullis with tower, herald, and keep, and records what this run measured.

## Done when

- The kluster checks pass at the story's head, and the log shows portcullis's and chronicle's restarts ending in their containers with restart count 0.
- `bash -n` and shellcheck pass on `integration/scripts/lib.sh`, and `flai test` on the changed paths passes.

## Notes
