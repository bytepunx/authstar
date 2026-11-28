---
id: I-0054
title: Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good
class: defect
status: closed
count: 1
cost: 30m
first_reported: 2026-11-28T05:20:22Z
last_reported: 2026-11-28T05:20:22Z
updated: 2026-11-28T22:12:55Z
---

# I-0054 Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good

## Description
Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good

## Instances

### 2026-11-28T05:20:22Z
Story: S-0048.
In s-0048's first checks run (04:37Z, at ae2d68d), the golden-path login's POST /identities/resolve failed inside redeemInvite: tower's 500 at 04:40:29Z has a stack trace through "async Promise.all (index 3)" and "redeemInvite (dist/routes/identities.js:132)", ending in "connect ECONNREFUSED 10.43.181.152:5432" (I-0046). tower/src/routes/identities.ts:151 handles 'invite.accept' first, and only then, in a separate Promise.all (lines 154-161), runs account.grant-role and account.grant-permission. So the invite was accepted and its grants were lost. Line 145 returns early for any invite that is no longer pending, so no later login can redeem it again. The second checks run in the same namespace (05:14Z, at 14edc12) logged in and resolved the account. It then got 403 at every step that needs the first-admin invite's permissions: web's billing settings ("this account does not have access to the \"billing\" section"), the plan-mapping form, and chronicle's report ("missing required permission: analytics:read"). One transient database failure during a first login leaves the tenant's first admin without the permissions their invite carried. The namespace stays unusable for the golden path until it is torn down. The flai-agent account cannot read the shared Postgres, so the invite's stored status was not read directly.

## Remediation

Story S-0060 remediates this issue, created from it at 2026-11-28T22:01:16Z.
Closed 2026-11-28T22:12:55Z: S-0060: redeemInvite in tower/src/routes/identities.ts now checks status, expiry, and contact first, writes the invite's role and permission grants and organization membership, and accepts the invite last (commit 954768ca, T-0260), so a failed grant leaves the invite pending and the next login redeems it once. Reproduced in tower/spec/behavior/identities.spec.ts by 'leaves an invite pending when a grant fails, so the next login redeems it once', with 'does not redeem an expired invite and grants nothing' guarding the expiry check.
