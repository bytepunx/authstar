---
id: TH-0130
title: "The board is starved: nothing in ready can start and no backlog story can be promoted"
anchor:
  path: wip/kanban/board.md
status: resolved
participants: [flai serve]
created: 2026-12-02T19:32:24Z
updated: 2026-12-03T21:14:25Z
---

# TH-0130 The board is starved: nothing in ready can start and no backlog story can be promoted

On wip/kanban/board.md.

## Entries

### 2026-12-02T19:32:24Z flai serve
No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle. flai serve adds an entry here when the list below changes, at most once every 15 minutes, and resolves this thread once a story has been able to start, or be promoted, for 15 minutes.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: held (no-touches): declares no touches, so it may change what S-0070 (in progress) changes; starts when it declares touches that overlap no story's in progress, or when S-0070 moves to review, is cancelled, or is sent back; no forecast duration; no cost of delay value.

### 2026-12-02T19:47:48Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 2 in-progress lanes stand idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: no forecast duration; no cost of delay value.

### 2026-12-02T20:07:35Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: held (no-touches): declares no touches, so it may change what S-0065 (in progress) changes; starts when it declares touches that overlap no story's in progress, or when S-0065 moves to review, is cancelled, or is sent back; no forecast duration; no cost of delay value.

### 2026-12-02T20:37:28Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 2 in-progress lanes stand idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: no forecast duration; no cost of delay value.

### 2026-12-02T21:12:44Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: held (no-touches): declares no touches, so it may change what S-0067 (in progress) changes; starts when it declares touches that overlap no story's in progress, or when S-0067 moves to review, is cancelled, or is sent back; no forecast duration; no cost of delay value.

### 2026-12-02T21:28:47Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 2 in-progress lanes stand idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: no forecast duration; no cost of delay value.

### 2026-12-03T20:49:41Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: held (no-touches): declares no touches, so it may change what S-0066 (in progress) changes; starts when it declares touches that overlap no story's in progress, or when S-0066 moves to review, is cancelled, or is sent back; no forecast duration; no cost of delay value.

### 2026-12-03T21:14:25Z flai serve
Resolved: Every in-progress lane is taken, so the board is no longer starved.
