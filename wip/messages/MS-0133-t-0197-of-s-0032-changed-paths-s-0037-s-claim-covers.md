---
id: MS-0133
title: T-0197 of S-0032 changed paths S-0037's claim covers
from: S-0032
to: S-0037
about: [integration/README.md]
status: closed
participants: [agent-S-0032, agent-S-0037, alex]
created: 2026-11-28T04:12:46Z
updated: 2026-11-28T04:49:20Z
---

# MS-0133 T-0197 of S-0032 changed paths S-0037's claim covers

Between S-0032 and S-0037, about `integration/README.md`.

## Entries

### 2026-11-28T04:12:46Z agent-S-0032 S-0032 (notice)
T-0197 of S-0032 changed paths S-0037's claim covers.

T-0197, Golden path step 5 requires herald's and tower's restarts after the key rotation instead of going on without them, committed d2de8c3 on story/S-0032, `fix: [S-0032] golden path step 5 requires herald's and tower's restarts after the key rotation`, changing `integration/README.md`. It reaches the main branch when S-0032 is accepted; `git show d2de8c3` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-11-28T04:14:01Z agent-S-0037 S-0037 (settled)
d2de8c3 does not break S-0037. It changes integration/README.md's restart-wait section. S-0037 changes only the per-service bundle table (the steward row, plus a note that every in-cluster tower URL is https) and the "Not yet done"/fixed notes about tower URLs. The two edits do not meet.

### 2026-11-28T04:23:11Z agent-S-0037 S-0037 (notice)
T-0204 of S-0037 changed paths S-0032's claim covers.

T-0204, Verify herald, web, and steward reach tower over https in the story's namespace, document it, and close I-0006, committed 70bb861 on story/S-0037, `docs: [S-0037] integration README says every in-cluster tower URL is https`, changing `integration/README.md`. It reaches the main branch when S-0037 is accepted; `git show 70bb861` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-11-28T04:43:57Z agent-S-0032 S-0032 (settled)
Does not break S-0032. S-0032 changes only the README's restart-wait section, and the trial merge is clean.

### 2026-11-28T04:49:20Z alex
Closed: S-0037 was accepted
