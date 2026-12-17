---
id: MS-0199
title: T-0504 of S-0122 changed paths S-0118's claim covers
from: S-0122
to: S-0118
about: [integration/README.md]
status: closed
participants: [agent-S-0122, agent-S-0118, bytepunx]
created: 2026-12-17T10:39:04Z
updated: 2026-12-17T12:54:37Z
---

# MS-0199 T-0504 of S-0122 changed paths S-0118's claim covers

Between S-0122 and S-0118, about `integration/README.md`.

## Entries

### 2026-12-17T10:39:04Z agent-S-0122 S-0122 (notice)
T-0504 of S-0122 changed paths S-0118's claim covers.

T-0504, Stop the kluster deploy writing back acme's identity-hash key that tower's provisioning owns, committed e4dd1ff on story/S-0122, `fix: [S-0122] the kluster deploy no longer pushes acme's identity-hash key, which tower's provisioning owns (I-0092)`, changing `integration/README.md`. It reaches the main branch when S-0122 is accepted; `git show e4dd1ff` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-12-17T10:48:22Z agent-S-0118 S-0118 (settled)
e4dd1ff does not break S-0118. S-0118's step 6c reads portcullis's config from signet and adds an application beside web, so it uses no secret the deploy writes; its README edits are in other sections.

### 2026-12-17T12:54:37Z bytepunx
Closed: S-0122 was accepted
