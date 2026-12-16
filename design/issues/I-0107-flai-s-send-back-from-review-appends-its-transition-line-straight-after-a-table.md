---
id: I-0107
title: flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main
class: defect
status: open
count: 2
cost: 10m
first_reported: 2026-12-16T03:38:12Z
last_reported: 2026-12-16T05:01:45Z
updated: 2026-12-16T05:01:45Z
---

# I-0107 flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main

## Description
flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main

## Instances

### 2026-12-16T03:38:12Z
Story: S-0102.
S-0102: flai serve sent S-0102 back on TH-0246 and appended "- 2026-12-16T03:20:09Z: moved to in-progress: ..." to the story's Notes directly under the Figures table, with no blank line. S-0117's acceptance committed it on main (cfd0a123), and S-0117's new markdown tier then stopped S-0102's close-out at 72e3a5e with MD058/blanks-around-tables on the story file, line 146. Fixed with flai edit S-0102 --body-stdin --autocommit (accea9d6), adding the blank line. Any story whose Notes end in a table and that is sent back from review gets the same finding, and it fails every story's close-out while it stays on main.

### 2026-12-16T05:01:45Z
Story: S-0105.
S-0105: its close-out at 9ad4529 stopped at the markdown tier on S-0102's story file, line 146, MD058: flai serve's 'moved to in-progress' line for S-0102's failed kluster checks sat straight under its Figures table, on main. S-0105 had recorded it as I-0106 before I-0107 reached main; I-0106 is closed as its duplicate. It cleared when S-0102 was accepted and archived.

## Remediation

Story S-0126 remediates this issue, created from it at 2026-12-16T05:01:02Z.
