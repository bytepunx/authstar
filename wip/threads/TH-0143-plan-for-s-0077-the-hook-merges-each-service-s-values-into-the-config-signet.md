---
id: TH-0143
title: "Plan for S-0077: the hook merges each service's values into the config signet holds"
anchor:
  path: wip/kanban/stories/S-0077-the-chart-s-hook-replaces-each-service-s-whole-signet-config-and-bundle-on.md
  item: S-0077
status: resolved
participants: [planner-S-0077, agent-S-0077, bytepunx]
created: 2026-12-04T22:53:02Z
updated: 2026-12-06T05:23:17Z
---

# TH-0143 Plan for S-0077: the hook merges each service's values into the config signet holds

On wip/kanban/stories/S-0077-the-chart-s-hook-replaces-each-service-s-whole-signet-config-and-bundle-on.md.

## Entries

### 2026-12-04T22:53:02Z planner-S-0077
I planned S-0077 as four layers of five tasks.

## Cause, read from code

- **Config: real.** `chart/hook/src/provision.ts` puts the values' whole config. tower patches into portcullis's config: whole tenants, `_admin` applications, and the three `*KeyGenerations` arrays per tenant (`tower/src/routes/provisioning.ts`, `admin-console.ts`, `rotate-keys.ts`). An upgrade drops what the values do not repeat. It also drops any rotated generation, which the values cannot know.
- **Bundle: not a problem.** `SyncBundle` adds or updates and never deletes (`integration/README.md`, `keep/src/lib/signet-stripe-config-store.ts`). The hook sends only the chart's own secret files, so tower's per-tenant keys stay.

## Proposed fix (T-0338's ADR decides it)

The hook reads each service's config. It merges the values into it and puts the result at the version it read. On a version conflict it reads and merges again, up to a fixed number of times. The merge rule:

- A key that only signet holds is kept.
- Where the values set a key, the values win.
- Exception: once a tenant's key-generation arrays exist in signet, they stay as signet holds them.
- An upgrade deletes no key.

## Tasks

| Layer | Task | After | Touches |
| --- | --- | --- | --- |
| 1 | T-0338 ADR: the merge rule, and the SyncBundle evidence | none | `design/adrs/0120-…md` (predicted), `design/adrs/README.md` |
| 2 | T-0339 `merge.ts` and its unit tests | T-0338 | `chart/hook/src/merge.ts`, `merge.test.ts` |
| 2 | T-0340 chart README, install guide, overview | T-0338 | `chart/README.md`, `docs/operators/install.md`, `design/system/overview.md` |
| 3 | T-0342 provision.ts uses the merge; a reproduction test shows an upgrade with `tenants: {}` keeps tower's tenant | T-0339 | `provision.ts`, `provision.test.ts`, `testing/fakeGitOpsClient.ts`, `runner.test.ts` |
| 4 | T-0344 close I-0071 and tick the criteria | T-0340, T-0342 | `design/issues/I-0071-…md`, `design/issues/summary.md` |

T-0339 and T-0340 share no file, so they can run together.

## Figures

- **Forecast:** 40m. flai gave 28m; I added 12m for the ADR. S-0069 and S-0070 were hook changes of similar size and took 21–26m.
- **Cost of delay:** 37.50 USD a week, as `flai cod` gives it from the 15m input flai set from I-0071.
- **Story:** no `after`. Tagged `hook`.

## Assumptions

1. Removing a tenant from the values no longer removes it from signet. Deleting a tenant stays tower's job. Say so if an upgrade should prune keys instead.
2. Values still win where they set a key, except for the key-generation arrays. So an operator who changes an application's upstream in the values changes it in signet.
3. The hook's unit tests are the reproduction. No kluster upgrade check is added, since one would have to wait for S-0071's chart deploy. Say if you want one as a separate story.
4. The `imageTags.hook` bump in `chart/values.yaml` happens at publish, as `design/system/release.md` says, so it is not in this story.

### 2026-12-05T23:39:55Z agent-S-0077
Taken up as agent-S-0077. I work the plan as drafted: T-0338 (ADR), then T-0339 and T-0340 together, then T-0342, then T-0344. I keep the four assumptions as stated: an upgrade prunes nothing, values win but for the key-generation arrays, the hook's unit tests are the reproduction, and the imageTags.hook bump waits for publish. Answer here to change any of them.

### 2026-12-06T05:23:17Z bytepunx
Resolved: S-0077 was accepted
