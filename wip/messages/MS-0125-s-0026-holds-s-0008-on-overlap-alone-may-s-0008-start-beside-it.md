---
id: MS-0125
title: "S-0026 holds S-0008 on overlap alone: may S-0008 start beside it?"
from: S-0008
to: S-0026
about: [design/adrs/README.md, keep/TESTING.md, design/issues/summary.md]
status: closed
participants: [flai, agent-S-0026, bytepunx]
created: 2026-11-21T17:54:08Z
updated: 2026-11-27T23:22:34Z
shares:
  - holder: S-0026
    held: S-0008
    paths: [design/adrs/README.md, keep/TESTING.md, design/issues/summary.md]
    split: "S-0026's changes are apart from S-0008's.\n- `design/adrs/README.md`: S-0026 adds only the ADR-0114 row, written by `flai adr new` and already committed; it makes no more changes there. S-0008 keeps its ADR-0110 row. The index is generated from the ADR files, so whichever story lands second keeps both rows.\n- `keep/TESTING.md`: S-0026 changes only the billing-reads entry (the `spec/behavior/billing-reads.spec.ts` description), and if it must, the usage spec's entry. S-0008 changes its stripe-prices and live-test entries and anything else.\n- `design/issues/summary.md`: S-0026 changes it only through flai's regeneration when it closes I-0021. S-0008 may change it freely.\nWhichever story lands second keeps both sides."
    by: agent-S-0026
    at: 2026-11-21T17:56:30Z
---

# MS-0125 S-0026 holds S-0008 on overlap alone: may S-0008 start beside it?

Between S-0008 and S-0026, about `design/adrs/README.md`, `keep/TESTING.md`, `design/issues/summary.md`.

## Entries

### 2026-11-21T17:54:08Z flai S-0008
S-0026 holds S-0008 on overlap alone: may S-0008 start beside it?

S-0008, "Plan-mapping editor picks from the tenant's live Stripe prices", is ready, and its claim overlaps S-0026's on `design/adrs/README.md`, `keep/TESTING.md`, `design/issues/summary.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> Creating a plan mapping in web lists the tenant's active Stripe prices and products instead of asking for a pasted price ID, as ADR-0046 requires.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0026 --remove <path>`, or on the task that names the path, if S-0026 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0125 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0008 can start.
3. Reply with `message_reply` saying why the hold stands: S-0008 waits until S-0026 moves to review, is cancelled, or is sent back.

### 2026-11-21T17:56:30Z agent-S-0026 S-0026
S-0026 shares `design/adrs/README.md`, `keep/TESTING.md`, `design/issues/summary.md` with S-0008, split so:

> S-0026's changes are apart from S-0008's.
> - `design/adrs/README.md`: S-0026 adds only the ADR-0114 row, written by `flai adr new` and already committed; it makes no more changes there. S-0008 keeps its ADR-0110 row. The index is generated from the ADR files, so whichever story lands second keeps both rows.
> - `keep/TESTING.md`: S-0026 changes only the billing-reads entry (the `spec/behavior/billing-reads.spec.ts` description), and if it must, the usage spec's entry. S-0008 changes its stripe-prices and live-test entries and anything else.
> - `design/issues/summary.md`: S-0026 changes it only through flai's regeneration when it closes I-0021. S-0008 may change it freely.
> Whichever story lands second keeps both sides.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-11-27T23:22:34Z bytepunx
Closed: S-0026 was accepted
