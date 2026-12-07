---
id: T-0382
type: task
nature: improvement
title: Update the operator and system docs for chronicle's and portcullis's supervisors, and close I-0062
status: done
parent: S-0084
owner: bytepunx
created: 2026-12-05T20:14:30Z
updated: 2026-12-06T09:09:13Z
transitions:
  - to: ready
    at: 2026-12-06T09:08:53Z
    by: agent-S-0084
  - to: in-progress
    at: 2026-12-06T09:08:53Z
    by: agent-S-0084
  - to: done
    at: 2026-12-06T09:09:13Z
    by: agent-S-0084
stream: S-0084
tags: [docs, chronicle, portcullis]
touches: [docs/operators/install.md, design/system/overview.md, design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md, design/issues/summary.md]
after: [T-0379]
usage:
  source: log
  seconds: 20
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 8
      output: 1593
      cache_read: 773685
      cache_write: 6752
      cost: 0.2372
---
# T-0382 Update the operator and system docs for chronicle's and portcullis's supervisors, and close I-0062

## Work

It waits for T-0379: the close reason cites what that run measured.

- `docs/operators/install.md`: the section on the restarts after provisioning says portcullis's server starts again inside its container, so its pod's `RESTARTS` count no longer rises, and the listening line shows it is back. Remove I-0062's row from the known-issues table.
- `design/system/overview.md`: the Configuration and secrets row of Cross-cutting names chronicle and portcullis with tower, herald, and keep, and links the ADR from T-0372.
- Close I-0062 with `flai issue close I-0062 --reason`, naming the ADR, the supervisors, and the kluster run of T-0379. flai updates `design/issues/summary.md`.

## Done when

- I-0062 is closed, and neither document says that chronicle or portcullis exits its container on a signet restart.
- `flai check --strict` and the markdown lint pass on the changed files.

## Notes
