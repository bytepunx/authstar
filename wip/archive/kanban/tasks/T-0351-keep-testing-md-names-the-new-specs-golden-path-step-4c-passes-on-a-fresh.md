---
id: T-0351
type: task
nature: remediation
title: keep/TESTING.md names the new specs, golden-path step 4c passes on a fresh kluster deploy of S-0076 and its rerun, and I-0069 is closed
status: done
parent: S-0076
owner: bytepunx
created: 2026-12-04T22:53:17Z
updated: 2026-12-06T07:58:45Z
transitions:
  - to: ready
    at: 2026-12-06T07:34:23Z
    by: agent-S-0076
  - to: in-progress
    at: 2026-12-06T07:34:23Z
    by: agent-S-0076
  - to: done
    at: 2026-12-06T07:58:45Z
    by: agent-S-0076
stream: S-0076
tags: [keep, kluster, docs]
touches: [keep/TESTING.md]
after: [T-0348, T-0350]
usage:
  source: log
  seconds: 1462
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 85
      output: 17610
      cache_read: 7815938
      cache_write: 157413
      cost: 3.129
---
# T-0351 keep/TESTING.md names the new specs, golden-path step 4c passes on a fresh kluster deploy of S-0076 and its rerun, and I-0069 is closed

## Work

This task waits for T-0348 and T-0350, because it documents and proves what they built. One of them may be cancelled by T-0345's answer; it waits for the other.

In `keep/TESTING.md`, list `keep/spec/behavior/webhook-partial-activation.spec.ts` beside `webhook-redelivery`, saying what it pins. Also list `webhook-hung-call.spec.ts`, which S-0061 added and the file lacks.

Deploy S-0076 to its namespace with `flai kluster deploy S-0076 --job`, which restarts keep before step 4c on a fresh deploy (D-0105). Then run the checks with `flai checks run S-0076 --job`. Step 4c must pass. If keep answered a 5xx, the log must show the redelivery and tower holding the role. Run the checks a second time at the same head. If step 4c fails with portcullis's 502, past the bound, that is I-0068, S-0075's (D-0128): record an instance of I-0068 and run again.

Close I-0069 with `flai issue close I-0069 --reason`, saying what fixed it, the spec that pins it, and the two runs' commits and logs.

## Done when

- `keep/TESTING.md` lists both specs.
- Two kluster checks runs of S-0076 at one head pass step 4c, and their logs are named in the close reason.
- I-0069 is closed with a reason that says what fixed it.

## Notes
