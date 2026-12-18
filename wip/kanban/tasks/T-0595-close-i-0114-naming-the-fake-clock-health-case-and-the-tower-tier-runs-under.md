---
id: T-0595
type: task
nature: remediation
title: Close I-0114 naming the fake-clock health case and the tower-tier runs under load that confirm it
status: backlog
parent: S-0142
owner: bytepunx
created: 2026-12-18T17:30:59Z
updated: 2026-12-18T17:30:59Z
transitions: []
stream: S-0142
tags: [tower, issues]
touches: [design/issues/I-0114-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md, design/issues/summary.md]
after: [T-0594]
---
# T-0595 Close I-0114 naming the fake-clock health case and the tower-tier runs under load that confirm it

## Work

Close I-0114 with `flai issue close I-0114 --reason "<reason>"`. The reason names T-0594's commit, the fake timers the never-settling `/_ready` case now uses, the reproduction case, and the tower-tier runs under load that passed. `flai issue close` writes the issue and regenerates `design/issues/summary.md`.

Waits for T-0594: the reason cites its commit and its runs.

## Done when

- I-0114's status is closed, and its remediation names T-0594's commit and the runs under load.
- `flai check --strict` passes on the story.

## Notes
