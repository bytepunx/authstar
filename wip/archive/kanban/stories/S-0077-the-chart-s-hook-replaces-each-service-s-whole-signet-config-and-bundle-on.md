---
id: S-0077
type: story
nature: improvement
title: The chart's hook replaces each service's whole signet config and bundle on every helm upgrade, so it may erase the tenants and keys tower wrote into portcullis's
status: done
owner: bytepunx
created: 2026-12-03T23:27:37Z
updated: 2026-12-06T05:23:17Z
transitions:
  - to: ready
    at: 2026-12-05T19:36:38Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-05T23:39:39Z
    by: agent-S-0077
  - to: review
    at: 2026-12-06T00:02:31Z
    by: agent-S-0077
  - to: done
    at: 2026-12-06T05:23:17Z
    by: bytepunx
tags: [hook]
topics: [chart, signet]
touches: [design/adrs/README.md, chart/hook/src/merge.ts, chart/hook/src/merge.test.ts, chart/hook/src/provision.ts, chart/hook/src/provision.test.ts, chart/hook/src/testing/fakeGitOpsClient.ts, chart/README.md, docs/operators/install.md, design/system/overview.md, design/issues/I-0071-the-chart-s-hook-replaces-each-service-s-whole-signet-config-and-bundle-on.md, design/issues/summary.md, design/adrs/0120-the-chart-s-hook-merges-each-service-s-values-into-the-config-signet-holds.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1382
  priced_by: harness
  turns:
    - day: 2026-12-05
      ceremony: 3
      work: 53
    - day: 2026-12-06
      work: 2
  models:
    - model: claude-opus-5-5
      input: 240
      output: 55496
      cache_read: 17470566
      cache_write: 255874
      cost: 6.4213
  strategic:
    - kind: planner
      seconds: 6
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 11
          output: 1866
          cache_read: 645437
          cache_write: 11572
          cost: 0.3188
    - kind: orchestrator
      seconds: 69
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 43
          output: 248
          cache_read: 1335449
          cache_write: 226369
          cost: 1.6662
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-03T23:27:37Z
  value: 37.5
  by: planner-S-0077
  at: 2026-12-04T22:52:01Z
forecast:
  duration: 40m
  delivery: 2026-12-06T03:48:00Z
  basis: "Its own forecast of 40m; 1st in the pull order with an in-progress limit of 2, behind S-0076."
  by: flai
  at: 2026-12-05T23:39:35Z
finalized:
  by: bytepunx
  at: 2026-12-05T19:36:28Z
---
# S-0077 The chart's hook replaces each service's whole signet config and bundle on every helm upgrade, so it may erase the tenants and keys tower wrote into portcullis's

## Goal

This story remediates [I-0071](../../../design/issues/I-0071-the-chart-s-hook-replaces-each-service-s-whole-signet-config-and-bundle-on.md), "The chart's hook replaces each service's whole signet config and bundle on every helm upgrade, so it may erase the tenants and keys tower wrote into portcullis's". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0071 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0071 is closed with `flai issue close I-0071 --reason` saying what fixed it

## Tasks
- T-0338 An ADR decides how the hook merges each service's values into the config signet holds, and records that SyncBundle deletes no secret
- T-0339 merge.ts merges a service's values into the config signet holds, keeping what only signet holds and tower's key generations
- T-0340 The chart README, the install guide, and the overview say an upgrade keeps what tower wrote into portcullis's config
- T-0342 The hook puts each service's values merged into the config signet holds, and a test shows an upgrade keeps a tenant tower wrote
- T-0344 I-0071 is closed with the reason that the hook now merges into the config signet holds and SyncBundle deletes no secret

## Notes

Cost of delay inputs set by flai from I-0071. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T22:31:04Z, 0 days before this story; under one cycle counts as one).

### Planning

What the code shows (read on main, 2026-12-04):

- The config half of I-0071 is real. `chart/hook/src/provision.ts` reads only the version with `GetServiceConfig`, then `PutServiceConfig`s the values' whole config. tower writes into portcullis's config with `PatchServiceConfig`: a whole `/tenants/<slug>` entry when the values lack it (`tower/src/routes/provisioning.ts`), `/tenants/<slug>/applications/_admin` (`provisioning.ts`, `admin-console.ts`), and appends to and prunes the three `*KeyGenerations` arrays (`tower/src/routes/rotate-keys.ts`). A `helm upgrade` drops every one of these that the values do not repeat, and a rotated key generation the values cannot know.
- The bundle half looks unfounded. The hook's `SyncBundle` sends only the chart's own secret files. `integration/README.md` and `keep/src/lib/signet-stripe-config-store.ts` record that `SyncBundle` adds or updates and never deletes, so tower's per-tenant keys in portcullis's bundle stay. The first task records the evidence, and the story closes that half as not occurring.

Proposed fix, which the first task's ADR decides: the hook reads each service's current config and puts the values merged into it, at the version it read. A key only signet holds is kept. Values win where they set a key, but at the paths tower owns: each tenant's `sessionKeyGenerations`, `internalKeyGenerations`, and `identityHashKeyGenerations`, kept as signet holds them once present. A version conflict re-reads and merges again, a bounded number of times. An upgrade deletes no key.

Touches, all files, none a folder:

| Touch | Source |
| --- | --- |
| `chart/hook/src/provision.ts` | design: I-0071's instance names it; it makes the put |
| `chart/hook/src/provision.test.ts` | layout: provision.ts's tests, where the reproduction goes |
| `chart/hook/src/merge.ts`, `chart/hook/src/merge.test.ts` | layout: a new module for the pure merge rule, beside the hook's other modules |
| `chart/hook/src/testing/fakeGitOpsClient.ts` | layout: the fake must answer `GetServiceConfig` with content and refuse a stale version |
| `chart/hook/src/runner.test.ts` | co-change: `flai touches suggest` lists it with provision.ts in 3 of 7 commits |
| `design/adrs/0120-…md`, `design/adrs/README.md` | design: the goal asks for the fix to be proposed first; the number and slug are predicted, `flai adr new` sets them |
| `chart/README.md` | design: its "Hook semantics" section says create-or-replace |
| `docs/operators/install.md` | design: its Upgrade and "Declare the tenant" sections warn of I-0071 |
| `design/system/overview.md` | design: its chart row links the hook's ADRs |
| `design/issues/I-0071-…md`, `design/issues/summary.md` | design: criterion 2's `flai issue close` writes both |

Left out: `chart/hook/src/index.ts`, which `flai touches suggest` lists at 43%, since the fix needs no new input; and `chart/values.yaml`, whose `imageTags.hook` moves at publish, as `design/system/release.md` says, not in this story.

Tagged `hook`: the fix ships in the hook's image; `chart/README.md` changes only in words.

No `after`: the fix reads nothing an open story writes. A kluster check of an upgrade would read S-0071's chart deploy, but the hook's unit tests reproduce the cause without a cluster.

Forecast: 40m. `flai forecast` gave 28m, from 111 s per size unit over 8 done improvement stories at size 15, which fits S-0069 and S-0070, hook changes of like size that took 26m and 21m of agent time. 12m is added for the ADR that decides the merge rule, which the size does not weigh. The delivery is flai's, 5th in the pull order, moved by the same 12m.

Cost of delay: 37.50 USD a week, as `flai cod` gives it, from the 15m time_lost_per_cycle flai set from I-0071 at 150 USD an hour. It stands. The one occurrence was read from code; the first upgrade after a tenant exists would cost more than 15m, but no occurrence measures that yet.
