---
id: S-0124
type: story
nature: remediation
title: "keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)"
status: done
owner: bytepunx
created: 2026-12-16T01:50:51Z
updated: 2026-12-17T20:44:20Z
transitions:
  - to: ready
    at: 2026-12-16T03:25:26Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-17T13:05:53Z
    by: agent-S-0124
  - to: review
    at: 2026-12-17T13:20:14Z
    by: agent-S-0124
  - to: done
    at: 2026-12-17T20:44:20Z
    by: bytepunx
tags: [keep]
topics: [testing, keep, postgres]
touches: [keep/spec/integration/boot-warm-pg-loss.integration.spec.ts, keep/TESTING.md, design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md, design/issues/summary.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 879
  priced_by: harness
  turns:
    - day: 2026-12-17
      ceremony: 4
      test_runs: 1
      work: 37
  models:
    - model: claude-opus-5-5
      input: 90
      output: 16980
      cache_read: 5610512
      cache_write: 143873
      cost: 2.613
  strategic:
    - kind: planner
      seconds: 195
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 78
          output: 19814
          cache_read: 5029698
          cache_write: 115718
          cost: 3.0014
    - kind: orchestrator
      seconds: 180
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 65
          output: 528
          cache_read: 2176945
          cache_write: 345370
          cost: 2.7071
cost_of_delay:
  inputs:
    time_lost_per_cycle: 14m
    by: flai
    at: 2026-12-16T01:50:51Z
  value: 35
  by: planner-S-0124
  at: 2026-12-16T03:23:32Z
forecast:
  duration: 40m
  delivery: 2026-12-17T14:46:00Z
  basis: "Its own forecast of 40m; 1st in the pull order with an in-progress limit of 2, behind S-0112."
  by: flai
  at: 2026-12-17T13:05:48Z
finalized:
  by: orchestrator
  at: 2026-12-16T03:24:49Z
---
# S-0124 keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)

## Goal

This story remediates [I-0095](../../../design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md), "keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0095 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0095 is closed with `flai issue close I-0095 --reason` saying what fixed it

## Tasks
- T-0509 Make keep's boot-warm-pg-loss spec wait until the pool has discarded the connection Postgres dropped before each next attempt
- T-0510 Describe the boot-warm-pg-loss spec's waits and cases in keep's TESTING.md as the fix leaves them
- T-0511 Run keep's integration tier repeatedly under host load and close I-0095

## Notes

Cost of delay inputs set by flai from I-0095. time_lost_per_cycle 14m: 7m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-12-09T00:19:28Z, 7.1 days before this story).

### Planning

Proposed fix, from I-0095's three instances. Each fails with one more boot attempt than the case expects: line 186 sees `[1, 2]` for `[1]`, line 199 sees `[1, 2, 3]` for `[1, 2]`, and line 165 sees `warmStores` reject with a search-adapter error for `StoreUnavailableError`. Herald's cause (I-0080) is not it: keep's spec already drops its trigger with `IF EXISTS`. The likely cause is I-0089's race. consequent-postgres 2.1.0 releases the client `pg_terminate_backend` ended without its error, so pg-pool keeps that dead connection idle until its close event arrives. Under load the next attempt can take it first, because `letThrough` returns without waiting on the pool, and a `SELECT 1` on `dbAdmin` only gives the event loop a turn. The fix is in the spec alone. Each wait between attempts ends only once the pool has discarded every connection Postgres dropped, a deterministic check such as `pool.totalCount` against the test database's live backends. The upstream release fix stays with S-0111, with no runtime shim meanwhile (D-0108, D-0109). T-0509 confirms the cause before it builds the fix.

Touches, all files:

| Touch | Source | Why |
|-------|--------|-----|
| `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` | design | named by every instance of I-0095 as the failing spec and line |
| `keep/TESTING.md` | co-change, layout | its entry for the spec says every wait makes a round trip, which the spec did not do and the fix changes |
| `design/issues/I-0095-…md`, `design/issues/summary.md` | criteria | `flai issue close` writes both |

`flai touches suggest` listed nothing at first, since the story declared no touches. From these four it listed only co-changes under 6%: other issues, and keep source files that the fix leaves alone. No folder touch. `keep/src/lib/boot-consequent.ts` and `keep/src/lib/pg-pool.ts` are not expected to change.

No `after`: the story reads nothing another open story writes. S-0111 also changes this spec: its T-0445 drops the `SELECT 1` workaround once consequent-postgres 2.1.1 ships. A trial merge judges that overlap. Whichever story lands second keeps the other's wait or drops it.

Figures:

- Forecast 40m, delivery 2026-12-16T10:58:00Z. `flai forecast` gave 10m (94 s per size unit over 3 done remediation stories, size 6). I raised it because T-0509 confirms a load-dependent race before it fixes it, and T-0511 runs keep's integration tier, with Postgres and RabbitMQ containers, 10 times under load before the close-out runs it again. S-0103, the like herald fix, took 14m in progress, and S-0101 took 91m. The delivery is flai's 10:28Z moved by the 30m added.
- Cost of delay 35 USD a week, as `flai cod` gave from flai's input of 14m lost per 168h cycle at 150 USD an hour. It stands. The input counts 2 occurrences. A third came at 01:53Z, after the story was made, and stopped S-0100's close-out again, so 35 is a floor. The input is not mine to change.
