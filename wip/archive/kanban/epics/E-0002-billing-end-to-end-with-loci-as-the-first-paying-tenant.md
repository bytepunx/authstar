---
id: E-0002
type: epic
nature: feature
title: Billing end to end, with loci as the first paying tenant
status: done
owner: alex
created: 2026-10-21T05:12:30Z
updated: 2026-11-28T04:31:02Z
transitions:
  - to: ready
    at: 2026-10-21T05:13:56Z
    by: claude
  - to: in-progress
    at: 2026-10-21T05:25:51Z
    by: claude
  - to: review
    at: 2026-11-28T04:17:51Z
    by: agent-S-0052
  - to: done
    at: 2026-11-28T04:31:02Z
    by: alex
tags: []
usage:
  source: sum
  seconds: 29692
  estimated: true
  priced_by: estimate
  turns:
    - day: 2026-11-06
      ceremony: 6
      hand_edits: 5
      work: 110
    - day: 2026-11-09
      ceremony: 8
      test_runs: 3
      hand_edits: 3
      work: 219
    - day: 2026-11-10
      ceremony: 10
      hand_edits: 10
      work: 190
    - day: 2026-11-14
      ceremony: 3
      hand_edits: 3
      work: 129
    - day: 2026-11-15
      ceremony: 2
      work: 4
    - day: 2026-11-18
      ceremony: 1
      hand_edits: 1
      work: 49
    - day: 2026-11-27
      ceremony: 5
      hand_edits: 1
      work: 72
    - day: 2026-11-28
      ceremony: 6
      hand_edits: 3
      work: 162
  models:
    - model: claude-opus-5-5
      input: 3222
      output: 829808
      cache_read: 385072328
      cache_write: 9231174
      cost: 155.7415
    - model: claude-sonnet-5-5
      input: 34
      output: 6023
      cache_read: 825874
      cache_write: 75070
      cost: 0.3306
  strategic:
    - kind: planner
      seconds: 242
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 24
          output: 10270
          cache_read: 489732
          cache_write: 71180
          cost: 0.0189
        - model: claude-opus-5-5
          input: 54
          output: 19884
          cache_read: 2513640
          cache_write: 127126
          cost: 1.9176
    - kind: orchestrator
      seconds: 1001
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 577
          output: 3962
          cache_read: 17017805
          cache_write: 2622622
          cost: 22.3964
---
# E-0002 Billing end to end, with loci as the first paying tenant

## Outcome

A tenant can connect its Stripe account, map prices to roles, send a user through checkout from a hosted upgrade page, and see the resulting subscription in the self-service widget; keep handles every webhook exactly once; and the semantics keep and tower apply on payment failure, dispute, and tenant-scoped plans are decided and recorded. `loci` migrates its Stripe billing onto keep as the acceptance case (`bytepunx/authstar-keep#1`, `bytepunx/authstar-tower#3`).

## Stories
- S-0004 Decide the billing semantics keep and tower share
- S-0005 Keep handles every Stripe event once and records what it decides
- S-0006 Serve GET /_authstar/me/subscription for the subscription-status widget
- S-0007 Hosted upgrade page that starts a Stripe checkout
- S-0008 Plan-mapping editor picks from the tenant's live Stripe prices
- S-0014 Tower retires the tenant entitlement scope
- S-0052 Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/

## Notes

From the 2026-10-20 audit: keep implements checkout, portal, plan mappings, trials, coupons, usage credentials, read-only billing views, and signature-verified webhooks, but nothing in web or steward calls checkout or portal sessions; the hosted upgrade page (ADR-0065) and `GET /me/subscription` (story keep/006) do not exist; webhooks have no event-id dedup; `invoice.payment_failed` revokes roles while keep's record stays `active`; dispute scope is read from metadata Stripe never copies; tenant-scoped role grants are dropped by tower; and `grantedRoles` means opposite things in keep and tower. The semantics stories come first.
- 2026-10-21T05:13:56Z: moved to ready: follows S-0004, which moved to ready
- 2026-10-21T05:25:51Z: moved to in-progress: follows S-0004, which moved to in-progress
- 2026-11-28T04:17:51Z: moved to review: follows S-0052, which moved to review
- 2026-11-28T04:31:02Z: moved to done: follows S-0052, which moved to done
