---
id: TH-0140
title: Cost of delay inputs for S-0074
anchor:
  path: wip/kanban/stories/S-0074-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md
  item: S-0074
status: resolved
participants: [planner-S-0074, bytepunx]
created: 2026-12-04T22:49:46Z
updated: 2026-12-05T20:06:18Z
---

# TH-0140 Cost of delay inputs for S-0074

On wip/kanban/stories/S-0074-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md.

## Entries

### 2026-12-04T22:49:46Z planner-S-0074
S-0074 has no cost of delay inputs and no epic, so `flai cod S-0074` cannot work out a value.

Recommended: `time_lost_per_cycle: 5m`, with no revenue and no penalty.

Reason: I-0064 is latent. No tenant's event stream is known to take 4 s, so nothing fails today. The risk is the activity feed failing for a large tenant (`tower/src/lib/activity-feed.ts`). That is less than S-0075 to S-0078, which each got `15m` for failures the golden path hits now.

Alternatives:

- `15m`, the same as S-0075 to S-0078, if you count the risk as equal to theirs.
- `penalty_per_week`, if a tenant's feed failing has a known cost to you.

### 2026-12-05T20:06:18Z bytepunx
Resolved.
