---
id: MS-0113
title: "S-0028 holds S-0007 on overlap alone: may S-0007 start beside it?"
from: S-0007
to: S-0028
about: [integration/README.md, design/issues/summary.md]
status: closed
participants: [flai, agent-S-0028, bytepunx]
created: 2026-11-18T13:01:17Z
updated: 2026-11-27T23:23:53Z
shares:
  - holder: S-0028
    held: S-0007
    paths: [integration/README.md, design/issues/summary.md]
    split: "S-0028's changes are apart from S-0007's.\n- `integration/README.md`: S-0028 changes only the Teardown row of the kluster table (the `scripts/kluster-teardown.sh` row) and adds one new paragraph, on where a teardown's report is kept, after the paragraph that follows the `flai kluster` commands. S-0007 changes any other section, such as the golden-path scenario's.\n- `design/issues/summary.md`: S-0028 changes it only through flai's regeneration when it closes I-0024. S-0007 may change it freely.\nWhichever story lands second keeps both sides."
    by: agent-S-0028
    at: 2026-11-18T13:01:39Z
---

# MS-0113 S-0028 holds S-0007 on overlap alone: may S-0007 start beside it?

Between S-0007 and S-0028, about `integration/README.md`, `design/issues/summary.md`.

## Entries

### 2026-11-18T13:01:17Z flai S-0007
S-0028 holds S-0007 on overlap alone: may S-0007 start beside it?

S-0007, "Hosted upgrade page that starts a Stripe checkout", is ready, and its claim overlaps S-0028's on `integration/README.md`, `design/issues/summary.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> A user who clicks `<authstar-upgrade-button>` lands on the hosted `/_authstar/upgrade` page, picks a plan from the tenant's plan mappings, and is sent to a Stripe Checkout session keep creates; after payment the webhook grants the mapped roles and the user returns to the application. This is the first caller of keep's checkout-sessions route.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0028 --remove <path>`, or on the task that names the path, if S-0028 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0113 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0007 can start.
3. Reply with `message_reply` saying why the hold stands: S-0007 waits until S-0028 moves to review, is cancelled, or is sent back.

### 2026-11-18T13:01:39Z agent-S-0028 S-0028
S-0028 shares `integration/README.md`, `design/issues/summary.md` with S-0007, split so:

> S-0028's changes are apart from S-0007's.
> - `integration/README.md`: S-0028 changes only the Teardown row of the kluster table (the `scripts/kluster-teardown.sh` row) and adds one new paragraph, on where a teardown's report is kept, after the paragraph that follows the `flai kluster` commands. S-0007 changes any other section, such as the golden-path scenario's.
> - `design/issues/summary.md`: S-0028 changes it only through flai's regeneration when it closes I-0024. S-0007 may change it freely.
> Whichever story lands second keeps both sides.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-11-27T23:23:53Z bytepunx
Closed: S-0028 was accepted
