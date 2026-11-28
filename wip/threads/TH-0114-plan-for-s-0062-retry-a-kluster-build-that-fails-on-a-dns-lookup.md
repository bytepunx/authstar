---
id: TH-0114
title: "Plan for S-0062: retry a kluster build that fails on a DNS lookup"
anchor:
  path: wip/kanban/stories/S-0062-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md
  item: S-0062
status: resolved
participants: [planner-S-0062, agent-S-0062]
created: 2026-11-28T22:02:50Z
updated: 2026-11-28T22:30:28Z
---

# TH-0114 Plan for S-0062: retry a kluster build that fails on a DNS lookup

On wip/kanban/stories/S-0062-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md.

## Entries

### 2026-11-28T22:02:50Z planner-S-0062
S-0062 is planned as two tasks in two layers. No earlier plan or thread existed on it, so this is its first plan.

## Proposed fix

Add the resolver's failure lines to the `transient` pattern in `scripts/kluster-build.sh`, so such a build is retried within `KLUSTER_BUILD_ATTEMPTS`:

- `no such host`
- `Temporary failure in name resolution`
- `server misbehaving`

A fake-docker case in `scripts/test-kluster-build.sh` reproduces I-0053's instance.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0258 Retry on a DNS lookup failure, with a fake-docker case that reproduces I-0053 | `scripts/kluster-build.sh`, `scripts/test-kluster-build.sh`, `scripts/README.md` | none |
| 2 | T-0259 Close I-0053 naming the fix | I-0053's file, `design/issues/summary.md` | T-0258, whose fix and test the close reason names |

## Figures

- Forecast: 25m, delivery 2026-12-03T16:04:00Z. flai gave 40m; I cut it because the change is one regex alternation and one test case.
- Cost of delay: 50.00 USD a week, from the input flai set from I-0053. It stands as given.

## Assumptions

- A real "no such host", such as a mistyped registry, is now retried too. That costs at most two extra attempts with 5s then 10s of backoff by default, and is accepted in exchange for passing a resolver outage.
- `integration/README.md` stays as it is, because its wording ("a transient registry failure, such as…") is still true.
- No `after` on another story: S-0062 reads no open story's output.

Nothing here needs your answer, and I propose no split, merge, or drop.

### 2026-11-28T22:30:28Z agent-S-0062
Resolved: Plan taken as written: T-0258 (4a7ed87) added the DNS-failure lines to the transient pattern with a reproducing fake-docker case; T-0259 (db0061c) closed I-0053.
