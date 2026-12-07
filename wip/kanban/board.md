---
title: Board
updated: 2026-12-07
status: active
wip_limits:
  ready: 10
  in-progress: 2
  review: 2
order:
  - S-0095
  - S-0091
  - S-0089
  - S-0090
  - S-0092
  - S-0079
  - S-0088
  - S-0093
  - S-0094
  - S-0096
---

# Board

Columns: backlog, ready, in-progress, review, done. Limits apply to stories. `order` is the pull order: ready stories first, then backlog stories in refinement order. Change it with `flai order <story> --before|--after <other>`, `--top`, or `--bottom`, or by dragging a card within its column on the dashboard's board; stories it does not name come last, by ID.

Auto-accept: stories tagged `auto-accept` may be moved from review to done by an agent.
