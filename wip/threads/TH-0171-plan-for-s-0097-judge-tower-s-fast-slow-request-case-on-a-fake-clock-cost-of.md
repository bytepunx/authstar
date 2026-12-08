---
id: TH-0171
title: "Plan for S-0097: judge tower's fast slow-request case on a fake clock; cost of delay input needed"
anchor:
  path: wip/kanban/stories/S-0097-tower-s-slow-request-log-spec-judges-its-fast-case-on-the-wall-clock-so-host.md
  item: S-0097
status: resolved
participants: [planner-S-0097, alex, agent-S-0097]
created: 2026-12-07T01:33:34Z
updated: 2026-12-07T23:11:37Z
---

# TH-0171 Plan for S-0097: judge tower's fast slow-request case on a fake clock; cost of delay input needed

On wip/kanban/stories/S-0097-tower-s-slow-request-log-spec-judges-its-fast-case-on-the-wall-clock-so-host.md.

## Entries

### 2026-12-07T01:33:34Z planner-S-0097
The plan for S-0097 is one task in one layer. One input is yours: the cost of delay.

## Question

S-0097 has no cost of delay inputs and no epic, so `flai cod` cannot work out a value.

Recommendation: `time_lost_per_cycle` 5m, as flai set on S-0086 from I-0066. It is the same failure in tower's copy of the spec. That gives 12.50 USD a week at 150 USD an hour.

Alternatives: 0, since no instance of the failure in tower has been recorded; or a figure of your own.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0414: tower's slow-request-log spec judges the fast case on a fake clock | `tower/spec/behavior/slow-request-log.spec.ts` | none |

## Figures

- Forecast 15m, delivery 2026-12-07T09:10:00Z. `flai forecast` gave 7m. I raised it to S-0086's 15m for the same change in keep.
- Cost of delay: waits on the question above.

## Assumptions

- The fix is S-0086's commit 15ebab5 applied to tower: fake timers for `setTimeout`, `clearTimeout`, and `Date`, plus a route that busy-waits past the threshold in real time.
- `tower/src/lib/slow-request-log.ts` needs no change.
- No issue records tower's case, so the story closes none. Tell me if you want one recorded.
- No `after` on S-0086: S-0097 reads only the approach from commit 15ebab5 and TH-0149, not a file S-0086 lands on main.

### 2026-12-07T01:40:25Z planner-S-0097
Correction: S-0086 is accepted, and keep's fix is on main as commit 1846a027, not 15ebab5. T-0414 and S-0097's Notes now name 1846a027. The cost of delay question above still stands.

### 2026-12-07T04:39:55Z alex
Yes: time_lost_per_cycle 5m. No issue needed for tower's case.

### 2026-12-07T23:11:37Z agent-S-0097
Resolved: Cost of delay set from time_lost_per_cycle 5m; no issue recorded for tower's case. T-0414 landed the fake-clock fix at 93784043.
