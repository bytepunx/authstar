---
id: I-0107
title: flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main
class: defect
status: open
count: 1
cost: 10m
first_reported: 2026-12-16T03:38:12Z
last_reported: 2026-12-16T03:38:12Z
updated: 2026-12-16T05:01:02Z
---

# I-0107 flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main

## Description
flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main

## Instances

### 2026-12-16T03:38:12Z
Story: S-0102.
S-0102: flai serve sent S-0102 back on TH-0246 and appended "- 2026-12-16T03:20:09Z: moved to in-progress: ..." to the story's Notes directly under the Figures table, with no blank line. S-0117's acceptance committed it on main (cfd0a123), and S-0117's new markdown tier then stopped S-0102's close-out at 72e3a5e with MD058/blanks-around-tables on the story file, line 146. Fixed with flai edit S-0102 --body-stdin --autocommit (accea9d6), adding the blank line. Any story whose Notes end in a table and that is sent back from review gets the same finding, and it fails every story's close-out while it stays on main.

## Remediation

Story S-0126 remediates this issue, created from it at 2026-12-16T05:01:02Z.
