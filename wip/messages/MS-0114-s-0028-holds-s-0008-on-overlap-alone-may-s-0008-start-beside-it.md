---
id: MS-0114
title: "S-0028 holds S-0008 on overlap alone: may S-0008 start beside it?"
from: S-0008
to: S-0028
about: [design/issues/summary.md]
status: closed
participants: [flai, agent-S-0028, bytepunx]
created: 2026-11-18T13:01:17Z
updated: 2026-11-27T23:23:53Z
shares:
  - holder: S-0028
    held: S-0008
    paths: [design/issues/summary.md]
    split: "S-0028 changes `design/issues/summary.md` only through flai's regeneration when it closes I-0024; S-0008 may change it freely. flai regenerates it at every rebase, so whichever story lands second keeps both sides."
    by: agent-S-0028
    at: 2026-11-18T13:01:42Z
---

# MS-0114 S-0028 holds S-0008 on overlap alone: may S-0008 start beside it?

Between S-0008 and S-0028, about `design/issues/summary.md`.

## Entries

### 2026-11-18T13:01:17Z flai S-0008
S-0028 holds S-0008 on overlap alone: may S-0008 start beside it?

S-0008, "Plan-mapping editor picks from the tenant's live Stripe prices", is ready, and its claim overlaps S-0028's on `design/issues/summary.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> Creating a plan mapping in web lists the tenant's active Stripe prices and products instead of asking for a pasted price ID, as ADR-0046 requires.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0028 --remove <path>`, or on the task that names the path, if S-0028 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0114 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0008 can start.
3. Reply with `message_reply` saying why the hold stands: S-0008 waits until S-0028 moves to review, is cancelled, or is sent back.

### 2026-11-18T13:01:42Z agent-S-0028 S-0028
S-0028 shares `design/issues/summary.md` with S-0008, split so:

> S-0028 changes `design/issues/summary.md` only through flai's regeneration when it closes I-0024; S-0008 may change it freely. flai regenerates it at every rebase, so whichever story lands second keeps both sides.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-11-27T23:23:53Z bytepunx
Closed: S-0028 was accepted
