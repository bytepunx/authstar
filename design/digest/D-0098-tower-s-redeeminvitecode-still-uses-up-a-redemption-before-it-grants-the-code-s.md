---
id: D-0098
title: "Tower's redeemInviteCode still uses up a redemption before it grants the code's roles, the defect S-0060 fixed in redeemInvite; reordering it is not a plain swap, so it waits for a story of its own"
kind: decision
sources: [S-0060, TH-0115, I-0054]
topics: [tower, node, code]
paths: [tower/src/routes/identities.ts, design/stories/tower/007-invites-and-invite-codes.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0098 Tower's redeemInviteCode still uses up a redemption before it grants the code's roles, the defect S-0060 fixed in redeemInvite; reordering it is not a plain swap, so it waits for a story of its own

S-0060 fixed I-0054 in `redeemInvite` (`tower/src/routes/identities.ts`): it now writes the invite's role grants, permission grants, and organization membership first, and sets `status: "accepted"` last, so a failed grant leaves the invite `pending` and the next login redeems it again. Tower story 007's "On success" item records that order.

`redeemInviteCode` in the same file was left as it was. Its planner wrote on TH-0115: "`redeemInviteCode` in the same file has the same defect. It runs `inviteCode.redeem`, which uses up a redemption, before it grants the roles. Moving the grants first is not as simple there: a redeem rejected after the grants, because the code ran out of redemptions, would leave grants with no redemption counted. I propose a separate remediation story for it rather than widening this one."

S-0060's narrative records under Decisions: "redeemInviteCode's same defect stays out of scope; the planner proposed a separate story on TH-0115 for the operator to choose." S-0060 was accepted on 2026-11-28 with no such story drafted and no issue recorded for it.

So a story that works on invite-code redemption should not assume it recovers from a failed grant: a code redemption whose grant throws is counted and its roles are lost. Fixing it needs the redemption-count check and the grants ordered so that neither a grant without a counted redemption nor a counted redemption without grants is left.

Source: S-0060, TH-0115, I-0054.
