---
title: Board
updated: 2026-11-28
status: active
wip_limits:
  ready: 10
  in-progress: 4
  review: 3
order:
  - S-0056
  - S-0057
  - S-0058
  - S-0059
  - S-0053
placed:
  S-0056:
    by: alex
    at: 2026-11-28T04:54:16Z
  S-0057:
    by: alex
    at: 2026-11-28T04:54:16Z
  S-0058:
    by: alex
    at: 2026-11-28T04:54:16Z
  S-0059:
    by: alex
    at: 2026-11-28T04:54:16Z
---

# Board

Columns: backlog, ready, in-progress, review, done. Limits apply to stories. `order` is the pull order: ready stories first, then backlog stories in refinement order. Change it with `flai order <story> --before|--after <other>`, `--top`, or `--bottom`, or by dragging a card within its column on the dashboard's board; stories it does not name come last, by ID.

Auto-accept: stories tagged `auto-accept` may be moved from review to done by an agent.
