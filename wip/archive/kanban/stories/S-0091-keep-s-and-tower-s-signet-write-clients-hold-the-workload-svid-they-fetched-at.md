---
id: S-0091
type: story
nature: remediation
title: "Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with \"bad certificate\""
status: done
owner: bytepunx
created: 2026-12-05T20:09:36Z
updated: 2026-12-07T19:54:56Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:59Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-07T04:40:46Z
    by: agent-S-0091
  - to: review
    at: 2026-12-07T04:56:59Z
    by: agent-S-0091
  - to: done
    at: 2026-12-07T19:54:56Z
    by: bytepunx
tags: [keep, tower, herald, signet]
touches: [keep/src/lib/signet-stripe-config-store.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts, keep/TESTING.md, tower/src/lib/signet-admin.ts, tower/spec/behavior/signet-admin.spec.ts, tower/TESTING.md, herald/src/lib/signet-admin.ts, herald/spec/behavior/signet-admin.spec.ts, herald/TESTING.md, design/system/overview.md, design/issues/I-0077-keep-s-and-tower-s-signet-write-clients-hold-the-workload-svid-they-fetched-at.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 982
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 2
      work: 36
  models:
    - model: claude-opus-5-5
      input: 122
      output: 36184
      cache_read: 7656816
      cache_write: 215531
      cost: 3.8577
  strategic:
    - kind: planner
      seconds: 23
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 58
          output: 3970
          cache_read: 2966501
          cache_write: 67021
          cost: 1.4112
    - kind: orchestrator
      seconds: 48
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 32
          output: 227
          cache_read: 1018216
          cache_write: 186848
          cost: 1.2943
cost_of_delay:
  inputs:
    time_lost_per_cycle: 1h10m
    by: flai
    at: 2026-12-05T20:09:36Z
  value: 175
  by: planner-S-0091
  at: 2026-12-05T20:13:04Z
forecast:
  duration: 45m
  delivery: 2026-12-07T12:30:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, behind S-0083."
  by: flai
  at: 2026-12-07T04:40:40Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:23:04Z
---
# S-0091 Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with "bad certificate"

## Goal

This story remediates [I-0077](../../../design/issues/I-0077-keep-s-and-tower-s-signet-write-clients-hold-the-workload-svid-they-fetched-at.md), "Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with "bad certificate"". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0077 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0077 is closed with `flai issue close I-0077 --reason` saying what fixed it

## Tasks
- T-0365 Keep's signet Stripe-config store dials its workload GitOps client per push, so a push after the startup SVID expires presents a fresh one
- T-0366 Tower's signet admin dials its workload GitOps client per push and per config patch, so a write after the startup SVID expires presents a fresh one
- T-0367 Herald's signet admin dials its workload GitOps client per push, so a key rotation after the startup SVID expires presents a fresh one
- T-0369 The overview and the three services' TESTING.md say signet writes dial per push, and I-0077 is closed with what fixed it

## Notes

Cost of delay inputs set by flai from I-0077. time_lost_per_cycle 1h10m: 35m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-12-05T19:18:45Z, 0 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0077's two instances: each signet write client dials `dialWorkloadGitOps` for each write and closes the connection when the write ends, in place of the one dial at startup. Each write then presents an SVID fetched from the SPIFFE Workload API at that moment, so no write outlives its certificate. Writes are rare (an operator setting Stripe config, tenant provisioning, key rotation), so a dial per write costs nothing that matters. The alternative, rebuilding the channel before the SVID's `notAfter`, needs the SVID's expiry, which `@bytepunx/signet-client` 0.9.0's `dialWorkloadGitOps` does not expose. The factories stay async with the same options, so `keep/src/server.ts`, `keep/src/sync-pricing.ts`, `tower/src/server.ts`, and `herald/src/server.ts` do not change.

Herald is in scope although the title names keep and tower: I-0077's second instance found the same startup dial in `herald/src/lib/signet-admin.ts`, and the first criterion asks that the cause no longer occur.

Tasks: T-0365 (keep), T-0366 (tower), and T-0367 (herald) form layer 1 and share no file. T-0369 (the overview, the three `TESTING.md` files, and closing I-0077) is layer 2, after all three, because it documents their fix.

Touches, all files, no folder:

| Touch | Source | Why |
|-------|--------|-----|
| `keep/src/lib/signet-stripe-config-store.ts` | design (I-0077) | The startup dial the issue names, line 152 |
| `tower/src/lib/signet-admin.ts` | design (I-0077) | The startup dial the issue names, line 122 |
| `herald/src/lib/signet-admin.ts` | design (I-0077) | The startup dial the issue's second instance names, line 97 |
| `keep/spec/behavior/signet-stripe-config-store.spec.ts` | layout | The spec that mocks `dialWorkloadGitOps` for keep's store |
| `tower/spec/behavior/signet-admin.spec.ts` | layout | The same for tower's signet admin |
| `herald/spec/behavior/signet-admin.spec.ts` | layout | The same for herald's signet admin |
| `keep/TESTING.md`, `tower/TESTING.md`, `herald/TESTING.md` | layout | Each service records its signet and SVID findings there; `tower/TESTING.md` already records the server SVID rotation (I-0002) |
| `design/system/overview.md` | design | Its Cross-cutting "Service identity" row says how services hold SVIDs |
| `design/issues/I-0077-…md`, `design/issues/summary.md` | criterion 2 | `flai issue close` writes both |

`flai touches suggest S-0091` listed nothing before the touches were written: the story declared none. With them, its co-change list put each service's `server.ts` at 3%; left out, since the factories keep their signature. No `after`: the fix reads no other story's output.

Figures:

- Forecast: 45m, delivery 2026-12-06T06:32:00Z. `flai forecast` gave 31m with the touches above (129 s per unit of size over 15 done remediation stories on claude-opus-5-5, size 14). Raised to 45m because the close-out runs the behavior tiers of three services, keep, tower, and herald. The delivery is flai's, 16th in the pull order, moved by the 14m added.
- Cost of delay: 175 USD a week, as `flai cod` works it out from the inputs flai set from I-0077 (1h10m lost per 168h cycle at 150 USD an hour). Kept as is. Each long-lived install that runs past an SVID's TTL (SPIRE's default 4h) loses every Stripe-config push, tenant provisioning, and herald key rotation until its pods restart, so the inputs may understate the cost; they are the operator's to change.
