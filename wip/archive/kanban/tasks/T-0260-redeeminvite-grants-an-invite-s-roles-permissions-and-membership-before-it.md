---
id: T-0260
type: task
nature: remediation
title: redeemInvite grants an invite's roles, permissions, and membership before it accepts the invite, so a failed grant leaves it pending for the next login
status: done
parent: S-0060
owner: bytepunx
created: 2026-11-28T22:02:48Z
updated: 2026-11-28T22:12:13Z
transitions:
  - to: ready
    at: 2026-11-28T22:08:55Z
    by: agent-S-0060
  - to: in-progress
    at: 2026-11-28T22:08:55Z
    by: agent-S-0060
  - to: done
    at: 2026-11-28T22:12:13Z
    by: agent-S-0060
stream: S-0060
tags: [tower, invites]
touches: [tower/src/routes/identities.ts, tower/spec/behavior/identities.spec.ts]
usage:
  source: log
  seconds: 198
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 34
      output: 3780
      cache_read: 2665535
      cache_write: 28897
      cost: 0.8327
---
# T-0260 redeemInvite grants an invite's roles, permissions, and membership before it accepts the invite, so a failed grant leaves it pending for the next login

## Work

- In `tower/src/routes/identities.ts`, reorder `redeemInvite` so that `invite.accept` is its last write:
  - Check first that the invite can be redeemed: `status === 'pending'`, not past `expiresAt` (the same test `isRedeemable` in `tower/src/actors/invite_actor.ts` makes), and the account's `contactId` matches. Return `false` on any mismatch, as now.
  - Then run `account.grant-role` for each role and `account.grant-permission` for each permission.
  - Then create the organization membership, as now. `findMembership` already makes it idempotent.
  - Accept the invite last. Return `false` when the accept is rejected, as now.
- A failed grant still throws, so the request still answers 500. The invite stays `pending`, so the next login redeems it again.
- A second redemption is safe. `roleGranted` and `permissionGranted` in `tower/src/actors/account_actor.ts` skip a grant the account already holds, so nothing is duplicated.
- Say in a comment above `redeemInvite` why acceptance comes last, citing I-0054.
- Leave `redeemInviteCode` as it is. The plan's thread proposes it as a story of its own.
- In `tower/spec/behavior/identities.spec.ts`, add a test that reproduces I-0054:
  - Wrap the in-memory consequent so that its first `account.grant-permission` throws.
  - Create a first-admin invite carrying a permission and a role.
  - The first `POST /identities/resolve` with the invite answers 500, and the invite is still `pending`.
  - A second resolve with the same identity hash answers `redeemed: true`. The account holds the permission and the role once each, and the invite is `accepted`.
- Add a second test: an invite whose `expiresAt` has passed grants nothing and answers `redeemed: false`.

This task waits for no other: it is the fix the rest of the story records.

## Done when

- `redeemInvite` accepts the invite only after every grant and the membership have been written
- The new tests fail on the old order and pass on the new one, and the rest of tower's behavior tier passes
- `flai test tower/src/routes/identities.ts tower/spec/behavior/identities.spec.ts` passes

## Notes
