---
id: S-0090
type: story
nature: remediation
title: The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed
status: done
owner: bytepunx
created: 2026-12-05T20:09:36Z
updated: 2026-12-07T22:30:07Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:57Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-07T21:36:41Z
    by: agent-S-0090
  - to: review
    at: 2026-12-07T22:28:17Z
    by: agent-S-0090
  - to: done
    at: 2026-12-07T22:30:07Z
    by: bytepunx
tags: [integration]
topics: [integration]
touches: [integration/scripts/lib-admin-grants.sh, integration/scripts/scenario-golden-path.sh, integration/README.md, scripts/golden-path-admin-grants.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md, design/issues/I-0076-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md, design/issues/summary.md, design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3107
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 2
      work: 126
  models:
    - model: claude-opus-5-5
      input: 332
      output: 45127
      cache_read: 27173834
      cache_write: 285228
      cost: 8.3863
  strategic:
    - kind: planner
      seconds: 25
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 66
          output: 3849
          cache_read: 3514199
          cache_write: 63674
          cost: 1.6632
    - kind: orchestrator
      seconds: 44
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 32
          output: 213
          cache_read: 1088017
          cache_write: 152062
          cost: 1.3334
cost_of_delay:
  inputs:
    time_lost_per_cycle: 40m
    by: flai
    at: 2026-12-05T20:09:36Z
  value: 100
  by: planner-S-0090
  at: 2026-12-05T20:14:33Z
forecast:
  duration: 1h
  delivery: 2026-12-08T11:28:00Z
  basis: "Its own forecast of 1h; 1st in the pull order with an in-progress limit of 2, behind S-0083 and S-0089."
  by: flai
  at: 2026-12-07T20:01:47Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:23:02Z
---
# S-0090 The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed

## Goal

This story remediates [I-0076](../../../design/issues/I-0076-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md), "The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0076 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0076 is closed with `flai issue close I-0076 --reason` saying what fixed it

## Tasks
- T-0368 The golden path grants its admin what the accepted first-admin invite holds and the account lacks, after step 2's login
- T-0370 A test reproduces I-0076 without a cluster: an account holding none of an accepted invite's grants gets each one, and no other case grants anything
- T-0371 Close I-0076, naming the golden path's grant top-up and its test

## Notes

Cost of delay inputs set by flai from I-0076. time_lost_per_cycle 40m: 40m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-04T23:12:05Z, 0.9 days before this story; under one cycle counts as one).

### Planning

Proposed solution. The golden path repairs its own admin, as the operator's hand repair on TH-0139 did (D-0048). After step 2's login it reads the first-admin invite, `GET /operator/tenants/<slug>/invites/<token>`, with the token step 2 already computes. When the invite is `accepted`, it grants the account each permission and role the invite carries and the account lacks, through tower's operator API. A `pending` invite gets nothing: that is this login's own redemption failing (I-0054), which step 6 must still report. Taking the grants from the invite keeps `FULL_TENANT_PERMISSIONS`, the 21 in `tower/src/routes/provisioning.ts`, in tower alone. Tower is not changed: an invite stays single-redemption (ADR 0092), and topping up an account is the harness's job, not the product's.

Tasks, one layer each: T-0368 writes `ensure_admin_grants` in a new `integration/scripts/lib-admin-grants.sh` and calls it from the scenario; T-0370 (after T-0368) tests it against a fake tower; T-0371 (after T-0370) closes I-0076. The helper gets its own file because `integration/scripts/lib.sh` is shared with the deploy, and a test must source it without running the scenario.

Touches. `flai touches suggest` had nothing to start from, since the story declared none; run on the scenario, it lists `integration/README.md` (40%) and `integration/scripts/lib.sh` (10%) as co-changes. All are files; no folder touch.

| Touch | Source | Why |
|-------|--------|-----|
| `integration/scripts/scenario-golden-path.sh` | design | I-0076 and D-0048 name step 2's invite redemption; T-0368 calls the helper there |
| `integration/scripts/lib-admin-grants.sh` | layout | New helper file, beside `lib.sh` and `lib-secrets.sh` |
| `integration/README.md` | co-change | 40% co-change; its golden-path section says step 2 grants `analytics:read` |
| `scripts/golden-path-admin-grants.test.sh` | layout | New test, named after `scripts/kluster-signet-forward.test.sh` |
| `scripts/test.sh` | layout | Its `harness` branch runs the harness tests |
| `system-flow.yaml` | layout | The `harness` tier's `paths` must list the new test |
| `scripts/README.md` | layout | Lists every script and test |
| `design/issues/I-0076-…md` | design | Criterion 2 closes it |
| `design/issues/summary.md` | layout | `flai issue close` may change it |

`integration/scripts/lib.sh` is left out: the helper goes in its own file. S-0080 touches `lib.sh`, `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`, and `integration/README.md` too; a trial merge judges that overlap, so there is no `after`.

Forecast: 1h, delivery 2026-12-06T10:22:00Z. `flai forecast` gave 36m (192 s per unit over 9 done remediation stories, size 11), the figure S-0080 got for moving an existing fix and testing it. Raised because here the helper is new code against two tower endpoints, and its test needs a fake tower that answers reads and records grants.

Cost of delay: 100.00 USD a week, as `flai cod` gives it from the inputs (40m lost per 168h cycle at 150 USD an hour). It stands as the inputs give it: every run of the golden path into `authstar` meets the fault until it is fixed, and each meeting cost the 40m I-0076 records.

No `after`: the story reads nothing an open story writes. S-0071, whose run found the fault, is done.
