---
id: S-0060
type: story
nature: remediation
title: Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good
status: done
owner: alex
created: 2026-11-28T22:01:16Z
updated: 2026-11-28T23:19:37Z
transitions:
  - to: ready
    at: 2026-11-28T22:08:15Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:08:22Z
    by: agent-S-0060
  - to: review
    at: 2026-11-28T22:29:09Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:50:10Z
    by: flai
  - to: review
    at: 2026-11-28T22:57:03Z
    by: agent-S-0060
  - to: done
    at: 2026-11-28T23:19:37Z
    by: alex
blocked:
  - from: 2026-11-28T22:18:22Z
    until: 2026-11-28T22:29:10Z
    reason: awaiting the operator on TH-0115
tags: [tower, invites]
touches: [tower/src/routes/identities.ts, tower/spec/behavior/identities.spec.ts, design/stories/tower/007-invites-and-invite-codes.md, design/issues/I-0054-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md, design/issues/summary.md, design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1015
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 2
      work: 102
  models:
    - model: claude-opus-5-5
      input: 260
      output: 29160
      cache_read: 20564357
      cache_write: 222937
      cost: 6.4242
  strategic:
    - kind: planner
      seconds: 63
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 2
          output: 3
          cache_read: 87909
          cache_write: 1346
          cost: 0.005
        - model: claude-opus-5-5
          input: 35
          output: 7496
          cache_read: 1596567
          cache_write: 72534
          cost: 1.0544
    - kind: orchestrator
      seconds: 100
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 63
          output: 449
          cache_read: 1972997
          cache_write: 302034
          cost: 2.4445
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-11-28T22:01:16Z
  value: 75
  by: planner-S-0060
  at: 2026-11-28T22:03:35Z
forecast:
  duration: 40m
  delivery: 2026-12-02T13:25:00Z
  basis: "Its own forecast of 40m; 18th in the pull order with an in-progress limit of 4, behind S-0057, S-0058, S-0059, S-0029, S-0034, S-0035, S-0036, S-0040, S-0041, S-0042, S-0044, S-0045, S-0047, S-0049, S-0050, S-0051 and S-0054."
  by: flai
  at: 2026-11-28T22:07:40Z
finalized:
  by: alex
  at: 2026-11-28T22:08:15Z
---
# S-0060 Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good

## Goal

This story remediates [I-0054](../../../design/issues/I-0054-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md), "Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0054 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0054 is closed with `flai issue close I-0054 --reason` saying what fixed it

## Tasks
- T-0260 redeemInvite grants an invite's roles, permissions, and membership before it accepts the invite, so a failed grant leaves it pending for the next login
- T-0261 Tower's invite story says an invite is accepted only after its grants are written, so a failed grant can be redeemed again
- T-0262 I-0054 is closed, naming the reorder in redeemInvite that fixed it

## Notes

Cost of delay inputs set by flai from I-0054. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T05:20:22Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0054's instance: `redeemInvite` in `tower/src/routes/identities.ts` writes the invite's role grants, permission grants, and organization membership first, and accepts the invite last. A failed grant then leaves the invite `pending`, so the next login redeems it again. A second redemption duplicates nothing: `roleGranted` and `permissionGranted` in `tower/src/actors/account_actor.ts` skip a grant the account already holds, and `findMembership` skips a membership that exists. `redeemInvite` checks expiry before it grants, as `isRedeemable` in `tower/src/actors/invite_actor.ts` does, so an expired invite grants nothing.

Touches, all files, no folder:

| Touch | Source | Why |
|-------|--------|-----|
| `tower/src/routes/identities.ts` | design | I-0054 names `redeemInvite` here; the fix is here (T-0260) |
| `tower/spec/behavior/identities.spec.ts` | layout | tower's behavior tests for `POST /identities/resolve`; the reproducing test goes here (T-0260) |
| `design/stories/tower/007-invites-and-invite-codes.md` | design | its "On success" item states the redemption order (T-0261) |
| `design/issues/I-0054-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md` | design | criterion 2 closes it (T-0262) |
| `design/issues/summary.md` | co-change | `flai issue close` rewrites it (T-0262) |

`flai touches suggest` also lists `tower/src/actors/account_actor.ts` and `tower/src/actors/invite_actor.ts` as co-changing. They are left out: the fix reads their idempotent grant handlers and the accept guard and changes neither. The rest it lists are other issues' files.

Forecast: 40m, delivery 2026-12-03T15:50:00Z, as `flai forecast` gives it after the touches were set. It stands: one reorder of a function and two behavior tests, plus a design line and an issue close.

Cost of delay: 75 USD a week, as `flai cod` works it from flai's input of 30m lost per 168h cycle at 150 USD an hour. It stands: one occurrence so far. A failure leaves a namespace unusable for the golden path until teardown, but the input already prices that occurrence.

No `after`: the story reads no other story's output. S-0049 handles tower's pg `error` event, the cause behind this instance, but this fix stands on its own.
- 2026-11-28T22:50:10Z: moved to in-progress: flai serve's checks of S-0060 against its kluster namespace ended failed, at the check golden-path, at commit 694807ad12f1
