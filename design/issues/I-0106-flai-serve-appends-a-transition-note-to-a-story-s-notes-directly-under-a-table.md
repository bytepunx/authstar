---
id: I-0106
title: flai serve appends a transition note to a story's Notes directly under a table, so the repository markdown tier fails on main with MD058 and stops every story's close-out
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-12-16T03:35:53Z
last_reported: 2026-12-16T03:35:53Z
updated: 2026-12-16T05:01:45Z
---

# I-0106 flai serve appends a transition note to a story's Notes directly under a table, so the repository markdown tier fails on main with MD058 and stops every story's close-out

## Description
flai serve appends a transition note to a story's Notes directly under a table, so the repository markdown tier fails on main with MD058 and stops every story's close-out

## Instances

### 2026-12-16T03:35:53Z
Story: S-0105.
S-0105's close-out at 9ad4529, after S-0117's acceptance added the repository-wide markdown tier, stopped at markdown with one finding outside S-0105: wip/kanban/stories/S-0102-...md:146 MD058/blanks-around-tables. S-0102's Notes end with a Figures table, and flai serve wrote "- 2026-12-16T03:20:09Z: moved to in-progress: flai serve's checks of S-0102 ... ended failed" on the next line with no blank line between. The same line is on main, so main fails the markdown tier and any story's close-out stops on another story's work item. The markdown tier lints wip/ (it ignores only wip/archive), while flai's own wip markdown check did not refuse this write.

## Remediation
Closed 2026-12-16T05:01:45Z: Duplicate of I-0107, which records the same defect (flai appends a transition line straight under a table in a story's Notes, so the markdown tier fails MD058 on main) and has remediation story S-0126; S-0105's occurrence is bumped on I-0107.
