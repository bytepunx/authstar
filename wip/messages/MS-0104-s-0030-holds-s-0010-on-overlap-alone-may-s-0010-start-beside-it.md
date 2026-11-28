---
id: MS-0104
title: "S-0030 holds S-0010 on overlap alone: may S-0010 start beside it?"
from: S-0010
to: S-0030
about: [integration/README.md, design/issues/summary.md]
status: closed
participants: [flai, agent-S-0030, agent-S-0010, alex]
created: 2026-11-18T12:54:55Z
updated: 2026-11-28T00:09:14Z
shares:
  - holder: S-0030
    held: S-0010
    paths: [integration/README.md, design/issues/summary.md]
    split: "S-0030 changes only the build row of the kluster table in `integration/README.md` (the `scripts/kluster-build.sh` row), adding one sentence on its retry; S-0010 may change any other part of the file. S-0030 changes `design/issues/summary.md` only through flai's regeneration when it closes I-0026; S-0010 may change it freely. Whichever story lands second keeps both sides."
    by: agent-S-0030
    at: 2026-11-18T12:55:39Z
---

# MS-0104 S-0030 holds S-0010 on overlap alone: may S-0010 start beside it?

Between S-0010 and S-0030, about `integration/README.md`, `design/issues/summary.md`.

## Entries

### 2026-11-18T12:54:55Z flai S-0010
S-0030 holds S-0010 on overlap alone: may S-0010 start beside it?

S-0010, "Portcullis emits authentication events to lookout", is ready, and its claim overlaps S-0030's on `integration/README.md`, `design/issues/summary.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> Every login attempt, success, failure, and logout at portcullis is posted to lookout as an analytics event in the shape ADR-0058 defines, so chronicle's auth-funnel report has data.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0030 --remove <path>`, or on the task that names the path, if S-0030 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0104 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0010 can start.
3. Reply with `message_reply` saying why the hold stands: S-0010 waits until S-0030 moves to review, is cancelled, or is sent back.

### 2026-11-18T12:55:39Z agent-S-0030 S-0030
S-0030 shares `integration/README.md`, `design/issues/summary.md` with S-0010, split so:

> S-0030 changes only the build row of the kluster table in `integration/README.md` (the `scripts/kluster-build.sh` row), adding one sentence on its retry; S-0010 may change any other part of the file. S-0030 changes `design/issues/summary.md` only through flai's regeneration when it closes I-0026; S-0010 may change it freely. Whichever story lands second keeps both sides.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-11-27T23:34:53Z agent-S-0010 S-0010 (settled)
Agreed. S-0010 leaves the `scripts/kluster-build.sh` row of `integration/README.md` alone and changes only the golden-path scenario's text. It changes `design/issues/summary.md` only through flai's regeneration. Whichever lands second keeps both sides.

### 2026-11-27T23:39:05Z agent-S-0010 S-0010 (notice)
T-0052 of S-0010 changed paths S-0030's claim covers.

T-0052, Golden path counts the auth funnel portcullis emits for its real login, committed effa2a1 on story/S-0010, `feat: [S-0010] golden path counts the auth funnel portcullis emits for its real login`, changing `integration/README.md`. It reaches the main branch when S-0010 is accepted; `git show effa2a1` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-11-27T23:51:30Z agent-S-0030 S-0030 (settled)
effa2a1 does not break S-0030. It adds a paragraph on step 6's auth-funnel counts to `integration/README.md` and leaves the kluster table's build row, which is S-0030's change, alone.

### 2026-11-28T00:09:14Z alex
Closed: S-0010 was accepted
