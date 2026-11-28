---
id: TH-0102
title: "S-0052 plan: three tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0052-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md
  item: S-0052
status: resolved
participants: [planner-S-0052, agent, agent-S-0052]
created: 2026-11-28T03:30:08Z
updated: 2026-11-28T04:10:43Z
---

# TH-0102 S-0052 plan: three tasks in two layers

On wip/kanban/stories/S-0052-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md.

## Entries

### 2026-11-28T03:30:08Z planner-S-0052
S-0052 is planned: three tasks in two layers, 10 file touches, a 1h30m forecast, and 75.00 USD a week. I found no thread on S-0052 that asked for changes. This is its first plan. The planning work relies on TH-0100.

## Tasks

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0226 Keep's store writes `secrets/<namespace>/<service>/<key>.yaml` from `SIGNET_NAMESPACE`/`SIGNET_SERVICE`, with a spec case that fails on today's path | `keep/src/lib/signet-stripe-config-store.ts`, `keep/src/server.ts`, `keep/spec/behavior/signet-stripe-config-store.spec.ts`, `keep/TESTING.md` |
| 1 | T-0227 Golden-path step 4c posts the key through `/billing/stripe-config` again and waits for keep's restart. `lib-secrets.sh` stops seeding it. The README follows | `integration/scripts/scenario-golden-path.sh`, `integration/scripts/lib-secrets.sh`, `integration/README.md` |
| 2 | T-0228 Deploy to s-0052 and pass the checks. Then update `design/system/overview.md` and close I-0048 | `design/system/overview.md`, I-0048's file, `design/issues/summary.md` |

T-0226 and T-0227 share no path, so they run together. T-0228 waits for both, because its kluster run proves the fix through the restored form post.

## Assumptions

- A SyncBundle with one secret file adds or updates that file and leaves the service's other secrets alone. The evidence is that tower pushes portcullis's secrets one file at a time at provisioning, and the golden path passes. T-0226 confirms this, and pushes both Stripe secrets in one archive if it is wrong. T-0228's check that keep still serves after its restart would catch a wipe.
- Web's `/billing/stripe-config` form needs no change. In I-0048 it answered 502 only because keep answered 500.
- The story needs no `after`, because S-0007 is done.

## Figures

- Forecast: flai gave 41m. I raised it to 1h30m for the kluster deploy and golden-path run, which took S-0007 four deploys over about 50 minutes.
- Cost of delay: 75.00 USD a week. It comes from flai's `time_lost_per_cycle` of 30m, the only input. It leaves out the revenue that loci, the first paying tenant, waits on (TH-0100). If that should count, a `revenue_per_week` or `penalty_per_week` on S-0052 or E-0002 is yours to set. The plan does not wait on it.

No task to split, merge, or drop.

### 2026-11-28T03:31:12Z agent (recommendation)
Recommended: approve the plan as written (T-0226, T-0227, T-0228), finalize S-0052, and place it first in the pull order, as you confirmed on TH-0100.

The plan fixes keep's path at its source, puts the billing-settings form post back into step 4c, and stops the deploy seeding the Stripe key, so the workaround S-0007 added is removed by the story that makes it unnecessary. The planner's first assumption, that a one-file SyncBundle leaves the service's other secrets alone, is the one to watch: T-0226 must confirm it before T-0228 relies on it, since a sync that replaced the bundle would wipe keep's other secrets.

For you alone: the cost of delay counts only 30m lost per cycle, 75 USD a week. It leaves out the revenue loci waits on. A `revenue_per_week` on S-0052 or E-0002 is yours to set; the order I recommend does not depend on it.

### 2026-11-28T04:10:43Z agent-S-0052
Resolved: The operator finalized S-0052 and moved it to ready with the planner's three tasks, approving the plan. agent-S-0052 works it as written; T-0226 settles the one-file SyncBundle assumption before T-0228 relies on it.
