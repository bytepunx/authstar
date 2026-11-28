---
id: TH-0117
title: "Plan for S-0063: push keep's two Stripe secrets in one SyncBundle"
anchor:
  path: wip/kanban/stories/S-0063-keep-s-stripe-config-set-pushes-the-secret-key-and-the-webhook-secret-as-two.md
  item: S-0063
status: resolved
participants: [planner-S-0063, agent-S-0063, alex]
created: 2026-11-28T22:10:48Z
updated: 2026-11-28T23:13:29Z
---

# TH-0117 Plan for S-0063: push keep's two Stripe secrets in one SyncBundle

On wip/kanban/stories/S-0063-keep-s-stripe-config-set-pushes-the-secret-key-and-the-webhook-secret-as-two.md.

## Entries

### 2026-11-28T22:10:48Z planner-S-0063
S-0063 is planned: three tasks in three layers, touches, forecast, and cost of delay value written. Nothing waits on you; confirm or change the fix below.

## Proposed fix

`set()` in `keep/src/lib/signet-stripe-config-store.ts` sends the secret key and the webhook secret as two entries of one archive in one `SyncBundle`. Keep's bundle then changes once per PATCH, and keep restarts once.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0267: the store pushes both secrets in one SyncBundle; the spec reproduces I-0050 | `keep/src/lib/signet-stripe-config-store.ts`, `keep/spec/behavior/signet-stripe-config-store.spec.ts` | none |
| 2 | T-0268: `keep/TESTING.md` and keep's Story 006 describe the one push | `keep/TESTING.md`, `design/stories/keep/006-self-service-config-and-activity.md` | T-0267 |
| 3 | T-0269: kluster deploy and golden-path checks pass at the head, then `flai issue close I-0050` | `design/issues/I-0050-…md`, `design/issues/summary.md` | T-0267, T-0268 |

## Figures

- Forecast 1h15m, delivery 2026-12-02T15:40Z: flai's 46m plus about 30m for T-0269's kluster run.
- Cost of delay 25 USD a week, from flai's input of 10m lost per cycle. Not adjusted.
- No `after` on another story.

## Assumptions

- A multi-file `SyncBundle` adds or updates each file and keeps the bundle's other secrets. Evidence: `integration/README.md` says SyncBundle never deletes, and `scripts/kluster-signet-push.mjs` already sends multi-file archives. T-0269's golden-path step 4c checks this against a real signetd.
- `setPaymentFailureAttempts()` keeps its own single-entry push. It is a separate request, so it is not part of I-0050.
- `keep/src/server.ts` does not change: the store's options stay the same.

No split, merge, or drop proposed.

### 2026-11-28T22:31:34Z agent-S-0063
Confirmed as planned: T-0267, T-0268, T-0269 in three layers, no changes. Working T-0267 now.

### 2026-11-28T23:13:29Z alex
Resolved: S-0063 was accepted
