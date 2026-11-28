---
id: S-0052
type: story
nature: remediation
title: "Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/"
status: done
parent: E-0002
owner: alex
created: 2026-11-28T01:23:13Z
updated: 2026-11-28T04:31:02Z
transitions:
  - to: ready
    at: 2026-11-28T04:09:49Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:09:56Z
    by: agent-S-0052
  - to: review
    at: 2026-11-28T04:17:51Z
    by: agent-S-0052
  - to: done
    at: 2026-11-28T04:31:02Z
    by: alex
tags: [keep]
touches: [keep/src/lib/signet-stripe-config-store.ts, keep/src/server.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts, keep/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/scripts/lib-secrets.sh, integration/README.md, design/system/overview.md, design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md, design/issues/summary.md, keep/src/sync-pricing.ts]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 488
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 1
      hand_edits: 1
      work: 33
  models:
    - model: claude-opus-5-5
      input: 160
      output: 35528
      cache_read: 11156860
      cache_write: 244689
      cost: 4.6954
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
      seconds: 117
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 68
          output: 414
          cache_read: 2103743
          cache_write: 304467
          cost: 2.6392
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-11-28T01:23:13Z
  value: 75
  by: planner-S-0052
  at: 2026-11-28T03:29:55Z
forecast:
  duration: 1h30m
  delivery: 2026-11-28T20:30:00Z
  basis: flai forecast's 41m (185 s per unit over 8 done remediation stories on claude-opus-5-5, size 13) raised for the kluster deploy and golden-path run T-0228 needs, which took S-0007 four deploys over about 50 minutes
  by: planner-S-0052
  at: 2026-11-28T03:29:55Z
finalized:
  by: alex
  at: 2026-11-28T04:09:42Z
---
# S-0052 Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/

## Goal

This story remediates [I-0048](../../../design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md), "Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0048 describes no longer occurs, with a test that reproduces it where one fits
- [x] Golden-path step 4c sets keep's Stripe test key through web's billing settings form (`/billing/stripe-config`) again, waits for keep's restart, and passes on a kluster namespace; `integration/scripts/lib-secrets.sh` no longer seeds keep's key from `STRIPE_LIVE_TEST_SECRET_KEY`
- [x] I-0048 is closed with `flai issue close I-0048 --reason` saying what fixed it

## Tasks
- T-0226 Keep's stripe-config store writes secrets/<namespace>/<service>/<key>.yaml, with a spec that reproduces I-0048
- T-0227 Golden-path step 4c sets keep's Stripe key through web's billing settings form again, and the deploy stops seeding it
- T-0228 Prove step 4c on kluster namespace s-0052, then close I-0048 and update the overview

## Notes

The operator confirmed on TH-0100 that this story is drafted now and planned ahead of the rest of the backlog: without it no tenant admin can set keep's Stripe key on a signet-backed install, which stands between E-0002 and loci as the first paying tenant. S-0007 seeds keep's key at deploy time in the meantime (TH-0100, answer A). The path fix is in `keep/src/lib/signet-stripe-config-store.ts`: tower's `signet-admin.ts` and `scripts/kluster-signet-push.mjs` write `secrets/<ns>/<svc>/<key>.yaml`. Check too whether a SyncBundle carrying one secret replaces the rest of keep's bundle.

Criterion 2 is unticked: its code is done, but its kluster run is not. Step 4c posts the key through `/billing/stripe-config`, waits for keep's restart, and `lib-secrets.sh` no longer seeds the key, and the harness tier passes. The live run on s-0052 could not be made: `kluster_deploy` refused a namespace on 2026-11-28 because S-0032 and S-0037 hold both agent namespaces, and review frees none (D-0072). The review's deploy runs step 4c against it.

Cost of delay inputs set by flai from I-0048. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T00:17:57Z, 0 days before this story; under one cycle counts as one).

### Planning

Touches, all files, no folder:

| Touch | Source | Why |
|-------|--------|-----|
| `keep/src/lib/signet-stripe-config-store.ts` | design | I-0048 and the Notes name it: the archive path is built at its `buildSecretArchive` |
| `keep/src/server.ts` | layout | It reads `SIGNET_NAMESPACE` and `SIGNET_SERVICE` and builds the store without them |
| `keep/spec/behavior/signet-stripe-config-store.spec.ts` | layout | The store's spec; its faked `syncBundle` exposes the tar header name a reproducing case asserts |
| `keep/TESTING.md` | layout | Its entry for the store says there is no `secrets/<service>/` prefix |
| `integration/scripts/scenario-golden-path.sh` | design | Criterion 2: step 4c's form post and restart wait |
| `integration/scripts/lib-secrets.sh` | design | Criterion 2: the `STRIPE_LIVE_TEST_SECRET_KEY` seeding comes out |
| `integration/README.md` | co-change | 37% of commits to the three starting paths change it; its step 4c table and key paragraph describe the seeding |
| `design/system/overview.md` | design | Its State section says no tenant admin can set keep's Stripe key yet (I-0048) |
| I-0048's file under `design/issues/` | design | Criterion 3 closes it |
| `design/issues/summary.md` | co-change | `flai issue close` regenerates it |

`flai touches suggest` listed nothing else above 30% but the integration manifests and secrets, which neither the fix nor the golden path changes. The story is tagged `keep`, the component it delivers to.

No `after`: the story reads nothing an open story writes. S-0007, whose seeding this story undoes, is done.

Forecast: `flai forecast` gave 41m (size 13: 3 criteria, 10 touches). Raised to 1h30m, because T-0228 needs a kluster deploy and a golden-path run, and S-0007's step 4c took four deploys over about 50 minutes. Delivery was moved back by the same amount.

Cost of delay: `flai cod` gives 75.00 USD a week from the flai-set input `time_lost_per_cycle` 30m at 150 USD an hour. It stands as the value, since these are the only inputs. It leaves out the revenue that loci, the first paying tenant, waits on (TH-0100). That figure is the operator's to give as `revenue_per_week` or `penalty_per_week`.
