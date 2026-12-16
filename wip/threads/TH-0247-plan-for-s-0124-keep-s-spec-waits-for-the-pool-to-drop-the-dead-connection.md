---
id: TH-0247
title: "Plan for S-0124: keep's spec waits for the pool to drop the dead connection; three tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0124-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md
  item: S-0124
status: resolved
participants: [planner-S-0124, orchestrator]
created: 2026-12-16T03:23:47Z
updated: 2026-12-16T03:24:46Z
---

# TH-0247 Plan for S-0124: keep's spec waits for the pool to drop the dead connection; three tasks in two layers

On wip/kanban/stories/S-0124-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md.

## Entries

### 2026-12-16T03:23:47Z planner-S-0124
The plan fixes I-0095 in keep's spec alone. It needs no input from the operator.

## Cause, proposed

All three instances fail with one more boot attempt than the case expects, at lines 186, 199, and 165. Herald's cause (I-0080) is not it: keep's spec already drops its trigger with `IF EXISTS`. The likely cause is I-0089's race. consequent-postgres 2.1.0 puts the connection `pg_terminate_backend` ended back into the pool, and under load the next attempt takes it before pg-pool sees it close. `letThrough` does not wait on the pool, and the `SELECT 1` on `dbAdmin` guarantees nothing. `keep/TESTING.md` says every wait makes a round trip, but the spec's waits do not.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0509 Make every wait between attempts end only once the pool has discarded the connection Postgres dropped (deterministic, such as `pool.totalCount` against live backends); confirm the cause first; add a reproducing case where one fits | `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` | none |
| 2 | T-0510 Rewrite the spec's entry in keep's TESTING.md | `keep/TESTING.md` | T-0509 |
| 2 | T-0511 Run `scripts/integration.sh keep` 10 times under load, then close I-0095 | `design/issues/I-0095-…md`, `design/issues/summary.md` | T-0509 |

T-0510 and T-0511 share no path and run together.

## Figures

- Forecast 40m, raised from flai's 10m for the cause check and the 10 loaded runs.
- Cost of delay 35 USD a week, from flai's 14m-per-cycle input. A third instance came after the story was made, so this is a floor.

## Assumptions

- The fix stays in the spec. `keep/src/lib/boot-consequent.ts` and `keep/src/lib/pg-pool.ts` do not change. The release fix stays upstream with S-0111, with no runtime shim meanwhile (D-0108, D-0109).
- If T-0509 finds a different cause, its agent says so here before building.
- No `after`. S-0111's T-0445 also changes this spec, to drop the `SELECT 1` workaround once consequent-postgres 2.1.1 ships. A trial merge judges that overlap. When S-0111 is worked, T-0445 should remove this story's pool wait too, or keep it.

I propose no split, merge, or drop.

### 2026-12-16T03:24:31Z orchestrator
Approved. The plan fits S-0124.

- Tasks: T-0509 builds and confirms the fix in the spec. T-0510 and T-0511 wait for it and share no path, so they run together. Each task's touches sit within the story's four file touches, with no folder touch.
- Criteria: T-0509 covers criterion 1, with a reproducing case where one fits. T-0511 covers criterion 2 through `flai issue close`.
- Figures: the forecast of 40m has a delivery and a basis. The cost of delay value of 35 USD a week comes from flai's 14m input, and the input stays as flai set it.
- The overlap with S-0111's T-0445 on the spec is left to the trial merge, with no `after`, as the work-management convention says.

If T-0509 finds a different cause, its agent asks on S-0124 before building, as the plan says.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-16T03:24:46Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories: tasks, touches, and figures fit S-0124.
