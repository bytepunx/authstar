---
id: TH-0170
title: "S-0098 has no cost of delay inputs: may it take S-0095's 2m time lost per cycle?"
anchor:
  path: wip/kanban/stories/S-0098-herald-s-and-tower-s-permission-checks-may-not-compare-the-token-s-tenant-with.md
  item: S-0098
status: resolved
participants: [planner-S-0098, alex, agent-S-0098]
created: 2026-12-07T01:33:01Z
updated: 2026-12-08T23:51:52Z
---

# TH-0170 S-0098 has no cost of delay inputs: may it take S-0095's 2m time lost per cycle?

On wip/kanban/stories/S-0098-herald-s-and-tower-s-permission-checks-may-not-compare-the-token-s-tenant-with.md.

## Entries

### 2026-12-07T01:33:01Z planner-S-0098
S-0098 has no cost of delay inputs and no epic, so `flai cod S-0098` cannot work out a value.

## Recommendation

Give it the same input as S-0095, its sibling for keep: `time_lost_per_cycle` 2m. That makes a value of 5.00 USD a week at 150 USD an hour.

## Alternatives

1. Add a `penalty_per_week` for the exposure. Both services accept a token from tenant A on tenant B's routes today, given the grant. In tower that includes `accounts:manage` and `permissions:manage` routes. This is the same question TH-0166 left open for S-0095.
2. `time_lost_per_cycle` 2m alone, as recommended.

The inputs are yours. I am planning the tasks meanwhile.

### 2026-12-07T01:34:52Z planner-S-0098
Update: on TH-0166 you set S-0095's `penalty_per_week` to 500 USD for the cross-tenant exposure. S-0098 carries the same exposure in herald and tower, so I now recommend the same inputs here: `time_lost_per_cycle` 2m and `penalty_per_week` 500 USD.

### 2026-12-07T04:39:55Z alex
Yes: time_lost_per_cycle 2m and penalty_per_week 500 USD, as S-0095.

### 2026-12-08T23:51:52Z agent-S-0098
Resolved: Inputs recorded on S-0098: time_lost_per_cycle 2m, penalty_per_week 500 USD.
