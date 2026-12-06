---
id: T-0344
type: task
nature: remediation
title: I-0071 is closed with the reason that the hook now merges into the config signet holds and SyncBundle deletes no secret
status: done
parent: S-0077
owner: bytepunx
created: 2026-12-04T22:52:48Z
updated: 2026-12-05T23:46:49Z
transitions:
  - to: ready
    at: 2026-12-05T23:46:43Z
    by: agent-S-0077
  - to: in-progress
    at: 2026-12-05T23:46:43Z
    by: agent-S-0077
  - to: done
    at: 2026-12-05T23:46:49Z
    by: agent-S-0077
stream: S-0077
tags: [hook]
touches: [design/issues/I-0071-the-chart-s-hook-replaces-each-service-s-whole-signet-config-and-bundle-on.md, design/issues/summary.md]
after: [T-0340, T-0342]
usage:
  source: log
  seconds: 6
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 562
      cache_read: 177068
      cache_write: 2593
      cost: 0.0651
---
# T-0344 I-0071 is closed with the reason that the hook now merges into the config signet holds and SyncBundle deletes no secret

## Work

Close I-0071 in the story's worktree with `flai issue close I-0071 --reason "<reason>" --commit`, the reason naming the ADR T-0338 wrote, the merge T-0342 put in `chart/hook/src/provision.ts` and its reproduction test, and the evidence that `SyncBundle` deletes no secret tower wrote. Tick criterion 1 once T-0342's reproduction passes, and criterion 2 once the issue is closed.

It waits for T-0342, the fix the reason names, and T-0340, so the install guide no longer warns of an open issue when it closes.

## Done when

- I-0071's status is closed and its body ends with the reason
- `design/issues/summary.md` no longer lists it as open, and both acceptance criteria are ticked

## Notes
