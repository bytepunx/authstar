---
id: T-0262
type: task
nature: remediation
title: I-0054 is closed, naming the reorder in redeemInvite that fixed it
status: done
parent: S-0060
owner: bytepunx
created: 2026-11-28T22:02:58Z
updated: 2026-11-28T22:13:01Z
transitions:
  - to: ready
    at: 2026-11-28T22:12:43Z
    by: agent-S-0060
  - to: in-progress
    at: 2026-11-28T22:12:43Z
    by: agent-S-0060
  - to: done
    at: 2026-11-28T22:13:01Z
    by: agent-S-0060
stream: S-0060
tags: [issues]
touches: [design/issues/I-0054-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md, design/issues/summary.md]
after: [T-0260]
usage:
  source: log
  seconds: 18
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 397
      cache_read: 279698
      cache_write: 3032
      cost: 0.0874
---
# T-0262 I-0054 is closed, naming the reorder in redeemInvite that fixed it

## Work

- Run `flai issue close I-0054 --reason "<reason>"`. The reason says that `redeemInvite` now writes the invite's grants and membership before it accepts the invite. It names the tests in `tower/spec/behavior/identities.spec.ts` that reproduce the failed grant, and the commit of T-0260.
- Do not edit `design/issues/summary.md` by hand: `flai issue close` rewrites it.

This task waits for T-0260, whose fix and tests the reason names.

## Done when

- `flai issue show I-0054` shows it closed with that reason, and `design/issues/summary.md` no longer lists it as open
- `flai check --strict` passes

## Notes
