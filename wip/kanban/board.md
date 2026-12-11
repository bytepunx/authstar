---
title: Board
updated: 2026-12-11
status: active
wip_limits:
  ready: 10
  in-progress: 2
  review: 2
order:
  - S-0116
  - S-0117
  - S-0103
placed:
  S-0116:
    by: alex
    at: 2026-12-11T00:49:51Z
  S-0117:
    by: alex
    at: 2026-12-11T00:49:51Z
---

# Board

Columns: backlog, ready, in-progress, review, done. Limits apply to stories. `order` is the pull order: ready stories first, then backlog stories in refinement order. Change it with `flai order <story> --before|--after <other>`, `--top`, or `--bottom`, or by dragging a card within its column on the dashboard's board; stories it does not name come last, by ID.

Auto-accept: stories tagged `auto-accept` may be moved from review to done by an agent.
