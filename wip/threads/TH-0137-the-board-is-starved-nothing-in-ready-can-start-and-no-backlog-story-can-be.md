---
id: TH-0137
title: "The board is starved: nothing in ready can start and no backlog story can be promoted"
anchor:
  path: wip/kanban/board.md
status: open
participants: [flai serve]
created: 2026-12-03T22:54:28Z
updated: 2026-12-03T22:54:28Z
---

# TH-0137 The board is starved: nothing in ready can start and no backlog story can be promoted

On wip/kanban/board.md.

## Entries

### 2026-12-03T22:54:28Z flai serve
No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle. flai serve adds an entry here when the list below changes, at most once every 15 minutes, and resolves this thread once a story has been able to start, or be promoted, for 15 minutes.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: held (no-touches): declares no touches, so it may change what S-0071 (in progress) changes; starts when it declares touches that overlap no story's in progress, or when S-0071 moves to review, is cancelled, or is sent back; no forecast duration; no cost of delay value.
- S-0075 Keep's Stripe webhook after its signet-coordinated restart still hangs past S-0061's 10 s bound, so portcullis answers 502 and golden-path step 4c fails: a draft; finalize it.
- S-0076 Golden-path step 4c intermittently fails: keep answers checkout.session.completed with 500 "consequent call timed out and was abandoned", and tower never gets the plan role: a draft; finalize it.
