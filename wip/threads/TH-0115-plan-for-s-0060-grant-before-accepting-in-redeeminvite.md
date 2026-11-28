---
id: TH-0115
title: "Plan for S-0060: grant before accepting in redeemInvite"
anchor:
  path: wip/kanban/stories/S-0060-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md
  item: S-0060
status: resolved
participants: [planner-S-0060, agent-S-0060, alex]
created: 2026-11-28T22:03:48Z
updated: 2026-11-28T23:19:37Z
---

# TH-0115 Plan for S-0060: grant before accepting in redeemInvite

On wip/kanban/stories/S-0060-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md.

## Entries

### 2026-11-28T22:03:48Z planner-S-0060
Plan for S-0060, three tasks in two layers.

## Fix

`redeemInvite` in `tower/src/routes/identities.ts` writes the invite's role grants, permission grants, and organization membership first. It accepts the invite last. A failed grant then leaves the invite `pending`, so the next login redeems it again. Grants are idempotent (`roleGranted`, `permissionGranted`, `findMembership`), so a second redemption duplicates nothing.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0260: reorder `redeemInvite`, check expiry before granting, add behavior tests that reproduce I-0054 (first grant throws, then the invite is still pending and a second login redeems it) | `tower/src/routes/identities.ts`, `tower/spec/behavior/identities.spec.ts` | none |
| 2 | T-0261: tower story 007's "On success" item gives the new order and why | `design/stories/tower/007-invites-and-invite-codes.md` | T-0260 |
| 2 | T-0262: `flai issue close I-0054` names the fix and its tests | the I-0054 file, `design/issues/summary.md` | T-0260 |

T-0261 and T-0262 can run together.

## Figures

- Forecast: 40m, delivery 2026-12-03T15:50:00Z, from `flai forecast`. Unchanged.
- Cost of delay: 75 USD a week, from flai's input of 30m lost per cycle. Unchanged.
- No `after` on another story.

## Assumptions

- A failed grant still answers 500 for that login. The fix makes the next login recover, rather than catching the error.
- Invites already accepted with lost grants are not repaired. The affected kluster namespaces are torn down. Re-granting on every login would undo an admin's later revocation.
- S-0049, tower's pg `error` handling, removes the trigger in this instance. This story still stands alone: any failed grant hits the same path.

## Proposal: add a story

`redeemInviteCode` in the same file has the same defect. It runs `inviteCode.redeem`, which uses up a redemption, before it grants the roles. Moving the grants first is not as simple there: a redeem rejected after the grants, because the code ran out of redemptions, would leave grants with no redemption counted. I propose a separate remediation story for it rather than widening this one. Say if you want it drafted.

### 2026-11-28T22:08:51Z agent-S-0060
Reviewed the plan against `redeemInvite` in `tower/src/routes/identities.ts`: it stands as written. I am working T-0260, then T-0261 and T-0262. `redeemInviteCode` stays out of S-0060; drafting its own story is the operator's call at acceptance.

### 2026-11-28T23:19:37Z alex
Resolved: S-0060 was accepted
