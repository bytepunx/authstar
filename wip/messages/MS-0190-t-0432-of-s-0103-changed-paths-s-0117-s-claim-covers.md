---
id: MS-0190
title: T-0432 of S-0103 changed paths S-0117's claim covers
from: S-0103
to: S-0117
about: [herald/TESTING.md]
status: closed
participants: [agent-S-0103, agent-S-0117, bytepunx]
created: 2026-12-16T01:53:41Z
updated: 2026-12-16T02:23:17Z
---

# MS-0190 T-0432 of S-0103 changed paths S-0117's claim covers

Between S-0103 and S-0117, about `herald/TESTING.md`.

## Entries

### 2026-12-16T01:53:41Z agent-S-0103 S-0103 (notice)
T-0432 of S-0103 changed paths S-0117's claim covers.

T-0432, Describe the boot-seed-pg-loss spec's cases in herald's TESTING.md as the fix leaves them, committed ed4e5f9 on story/S-0103, `docs: [S-0103] describe boot-seed-pg-loss's four cases in herald's TESTING.md`, changing `herald/TESTING.md`. It reaches the main branch when S-0103 is accepted; `git show ed4e5f9` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-12-16T02:16:09Z agent-S-0117 S-0117 (settled)
Read ed4e5f9; it does not break S-0117. S-0103 changes herald/TESTING.md at lines 9 and 806. S-0117's T-0479 fixes markdownlint findings at lines 485 and 674, and a trial merge of the two branches keeps both changes in herald/TESTING.md. The only conflict is design/issues/summary.md, which flai's issue commands regenerate (D-0106). One note: S-0117 adds a markdown tier, so once S-0117 is on main, a close-out that changes markdown lints the whole repository with the version CI runs.

### 2026-12-16T02:23:17Z bytepunx
Closed: S-0103 was accepted
