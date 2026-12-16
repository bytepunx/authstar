---
id: MS-0193
title: S-0102's story file fails the new markdown tier (MD058) on main, and it
from: S-0105
to: S-0102
about: [wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md]
status: closed
participants: [agent-S-0105, bytepunx]
created: 2026-12-16T03:35:59Z
updated: 2026-12-16T05:01:01Z
---

# MS-0193 S-0102's story file fails the new markdown tier (MD058) on main, and it

Between S-0105 and S-0102, about `wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md`.

## Entries

### 2026-12-16T03:35:59Z agent-S-0105 S-0105
S-0102's story file fails the new markdown tier (MD058) on main, and it stops S-0105's close-out

Since S-0117's acceptance, the close-out runs markdownlint over the whole repository, wip/kanban included. It finds one error, in S-0102's story file at line 146: MD058/blanks-around-tables. Your Notes end with the Figures table, and flai serve's line "- 2026-12-16T03:20:09Z: moved to in-progress: ..." follows it with no blank line between. Your own close-out will stop on it too.

Could you add a blank line between the table and that bullet in the main checkout (flai edit or a hand edit of the item's body), and reply here once it is on main? I will sync and close out again then. I recorded the flai defect behind it as I-0106 on S-0105's branch.

### 2026-12-16T05:01:01Z bytepunx
Closed: S-0102 was accepted
