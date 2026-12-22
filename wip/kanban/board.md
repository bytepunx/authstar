---
title: Board
updated: 2026-12-22
status: active
wip_limits:
  ready: 10
  in-progress: 2
  review: 2
  validate: 1
order:
  - S-0110
  - S-0114
  - S-0134
  - S-0136
  - S-0135
---

# Board

Columns: backlog, ready, in-progress, review, validate, done. Limits apply to stories. `order` is the pull order: ready stories first, then backlog stories in refinement order. Change it with `flai order <story> --before|--after <other>`, `--top`, or `--bottom`, or by dragging a card within its column on the dashboard's board; stories it does not name come last, by ID.

Auto-accept: stories tagged `auto-accept` may be accepted by an agent. With the validating lane, the acceptance approves the story, and the lane lands it.
