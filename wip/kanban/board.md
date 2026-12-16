---
title: Board
updated: 2026-12-16
status: active
wip_limits:
  ready: 10
  in-progress: 2
  review: 2
order:
  - S-0111
  - S-0112
  - S-0118
  - S-0119
  - S-0121
  - S-0122
  - S-0124
  - S-0125
  - S-0130
  - S-0131
  - S-0132
---

# Board

Columns: backlog, ready, in-progress, review, done. Limits apply to stories. `order` is the pull order: ready stories first, then backlog stories in refinement order. Change it with `flai order <story> --before|--after <other>`, `--top`, or `--bottom`, or by dragging a card within its column on the dashboard's board; stories it does not name come last, by ID.

Auto-accept: stories tagged `auto-accept` may be moved from review to done by an agent.
