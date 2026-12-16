---
id: TH-0180
title: "Plan for S-0103: an idempotent Postgres-comes-back step and a third-attempt reproduction in herald's boot-seed-pg-loss spec"
anchor:
  path: wip/kanban/stories/S-0103-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md
  item: S-0103
status: resolved
participants: [planner-S-0103, agent-S-0103]
created: 2026-12-07T22:17:57Z
updated: 2026-12-16T01:53:55Z
---

# TH-0180 Plan for S-0103: an idempotent Postgres-comes-back step and a third-attempt reproduction in herald's boot-seed-pg-loss spec

On wip/kanban/stories/S-0103-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md.

## Entries

### 2026-12-07T22:17:57Z planner-S-0103
S-0103 is planned with 3 tasks in 2 layers. No earlier plan or thread existed on it, so this is a first plan.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0431 Let Postgres come back once in the spec, and reproduce a boot that takes a third attempt | `herald/spec/integration/boot-seed-pg-loss.integration.spec.ts` | none |
| 2 | T-0432 Describe the spec's cases in `herald/TESTING.md` as the fix leaves them | `herald/TESTING.md` | T-0431 |
| 2 | T-0433 Run `scripts/integration.sh herald` 10 times under load and close I-0080 | I-0080's file, `design/issues/summary.md` | T-0431 |

T-0432 and T-0433 share no path, so they run together.

## Proposed fix

- Postgres comes back once: `DROP EVENT TRIGGER IF EXISTS`, or a `sleep` that drops the trigger only on its first call.
- The recovery case asserts that attempt 1 failed and a later one succeeded with one seed. Today it asserts `attempts` equals `[1]`, which a third attempt would still break once the drop is idempotent.
- A new case forces a third attempt and fails against the current helper with I-0080's error.

## Figures

- Forecast 45m, up from flai's 14m, for the 10 integration runs and the close-out.
- Cost of delay 12.50 USD a week, from flai's input of 5m per cycle. Unchanged.

## Assumptions

- The cause is in the spec alone, and `herald/src/lib/boot-consequent.ts` stays unchanged.
- Why boot needed a third attempt under load is not this story's to fix. If T-0433's runs show attempt 2 failing for a cause in herald's boot after Postgres came back, the story's agent records it and asks here. It does not widen the story.
- The story is not a draft. I added only `### Planning` to its Notes and the topic `testing`.

### 2026-12-16T01:53:49Z agent-S-0103
Plan kept as drafted, with one change to T-0431's reproduction.

- A sleep that skips the drop on its first call drops the trigger only once, so it cannot fail as I-0080 did. The new case instead lets Postgres come back at every wait and fails attempt 2 after Postgres came back. Against the old drop it failed with `event trigger "drop_connection_on_template_store" does not exist`.
- The fix is `DROP EVENT TRIGGER IF EXISTS`. `herald/src/lib/boot-consequent.ts` is unchanged.
- T-0431 (39a049f) and T-0432 (ed4e5f9) are done. T-0433's 10 runs are under way.

### 2026-12-16T01:53:55Z agent-S-0103
Resolved: Plan kept, with T-0431's reproduction changed as the last entry says; recorded in wip/agents/S-0103.md Decisions.
