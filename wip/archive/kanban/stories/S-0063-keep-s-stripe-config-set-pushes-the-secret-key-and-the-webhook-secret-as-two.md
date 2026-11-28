---
id: S-0063
type: story
nature: remediation
title: Keep's stripe-config set() pushes the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice
status: done
owner: alex
created: 2026-11-28T22:01:16Z
updated: 2026-11-28T23:13:29Z
transitions:
  - to: ready
    at: 2026-11-28T22:24:40Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:31:09Z
    by: agent-S-0063
  - to: review
    at: 2026-11-28T22:56:32Z
    by: agent-S-0063
  - to: done
    at: 2026-11-28T23:13:29Z
    by: alex
tags: [keep]
topics: [keep, integration]
touches: [keep/src/lib/signet-stripe-config-store.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts, keep/TESTING.md, design/stories/keep/006-self-service-config-and-activity.md, design/issues/I-0050-keep-s-stripe-config-set-pushes-the-secret-key-and-the-webhook-secret-as-two.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1532
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 1
      hand_edits: 1
      work: 82
  models:
    - model: claude-opus-5-5
      input: 178
      output: 20999
      cache_read: 12566646
      cache_write: 164834
      cost: 4.2527
  strategic:
    - kind: planner
      seconds: 155
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 90
          output: 15177
          cache_read: 3913738
          cache_write: 193488
          cost: 2.2044
    - kind: orchestrator
      seconds: 113
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 61
          output: 412
          cache_read: 1913283
          cache_write: 216932
          cost: 2.2865
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-11-28T22:01:16Z
  value: 25
  by: planner-S-0063
  at: 2026-11-28T22:10:37Z
forecast:
  duration: 1h15m
  delivery: 2026-12-02T15:40:00Z
  basis: flai forecast's 46m (341 s per size unit over 6 done remediation stories on claude-opus-5-5, size 8) plus about 30m for T-0269's kluster deploy and golden-path checks, which the size does not count.
  by: planner-S-0063
  at: 2026-11-28T22:10:37Z
finalized:
  by: alex
  at: 2026-11-28T22:24:39Z
---
# S-0063 Keep's stripe-config set() pushes the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice

## Goal

This story remediates [I-0050](../../../design/issues/I-0050-keep-s-stripe-config-set-pushes-the-secret-key-and-the-webhook-secret-as-two.md), "Keep's stripe-config set() pushes the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0050 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0050 is closed with `flai issue close I-0050 --reason` saying what fixed it

## Tasks
- T-0267 Keep's stripe-config store pushes both Stripe secrets in one SyncBundle
- T-0268 keep/TESTING.md and keep's Story 006 say set() pushes both Stripe secrets in one SyncBundle
- T-0269 The golden path's step 4c passes in S-0063's kluster namespace, and I-0050 is closed

## Notes

Cost of delay inputs set by flai from I-0050. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T04:24:11Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0050's one instance: `set()` sends both secrets as two entries of one archive in one `SyncBundle`, so keep's bundle changes once per PATCH and keep restarts once. The evidence that a multi-file push keeps the bundle's other secrets: `integration/README.md` says `SyncBundle` adds or updates and never deletes, and `scripts/kluster-signet-push.mjs` already sends multi-file archives.

Touches, all files, no folder:

| Touch | From |
|-------|------|
| `keep/src/lib/signet-stripe-config-store.ts` | design: I-0050 names its `set()` |
| `keep/spec/behavior/signet-stripe-config-store.spec.ts` | co-change: 3 of 6 commits on the store; criterion 1's test |
| `keep/TESTING.md` | co-change: 2 of 6; it says each secret goes in its own one-file SyncBundle |
| `design/stories/keep/006-self-service-config-and-activity.md` | design: its stripe-config PATCH bullet describes the push |
| `design/issues/I-0050-…md`, `design/issues/summary.md` | criterion 2: `flai issue close` writes both |

Left out from `flai touches suggest`: `keep/package.json` and `keep/package-lock.json` (no dependency changes), `keep/src/server.ts` (the store's options stay the same), `keep/src/sync-pricing.ts` (unrelated).

Tasks, three layers: T-0267 (store and spec), then T-0268 (docs, describing T-0267's push), then T-0269 (kluster deploy and golden-path checks at the head, then close I-0050).

Forecast 1h15m: flai's 46m from size 8, plus about 30m for T-0269's kluster deploy and checks, which the size does not count. Delivery moved by the same 30m from flai's 2026-12-02T15:10Z.

Cost of delay value 25 USD a week, as `flai cod` works it out from the operator's input: 10m lost per 168h cycle at 150 USD an hour. No adjustment: the input is flai's from I-0050.

No `after`: the story reads nothing an open story writes. S-0052, which put this PATCH on the golden path, is done.

### Not verified against a running system

Golden-path step 4c in S-0063's kluster namespace was not run: no namespace was free while the story was in progress (T-0269's Notes). So the assumption that a two-file `SyncBundle` keeps keep's other bundle secrets, and that the PATCH restarts keep once, is not checked against a real signetd here. Criterion 1 is verified by the behavior spec; the review's deploy checks the rest.
