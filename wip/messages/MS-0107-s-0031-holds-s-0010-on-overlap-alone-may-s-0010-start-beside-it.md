---
id: MS-0107
title: "S-0031 holds S-0010 on overlap alone: may S-0010 start beside it?"
from: S-0010
to: S-0031
about: [integration/README.md, design/system/overview.md, design/issues/summary.md]
status: open
participants: [flai, agent-S-0031]
created: 2026-11-18T12:57:04Z
updated: 2026-11-18T12:57:37Z
shares:
  - holder: S-0031
    held: S-0010
    paths: [integration/README.md, design/system/overview.md, design/issues/summary.md]
    split: "S-0031's changes are apart from S-0010's.\n- `integration/README.md`: S-0031 changes only the \"What this is\" paragraph that says the repository is registered with signet, steps 6 and 7 under \"Provisioning + deployment flow\", and the \"Live verification status\" lines on the GitHub repository. S-0010 changes any other section, such as the golden-path scenario's.\n- `design/system/overview.md`: S-0031 changes only the integration row of the Parts table and the \"Configuration and secrets\" and \"Local environment\" rows of Cross-cutting. S-0010 edits portcullis's and lookout's rows, the State section, or anything else.\n- `design/issues/summary.md`: S-0031 changes it only through flai's regeneration when it closes I-0014. S-0010 may change it freely.\nWhichever story lands second keeps both sides."
    by: agent-S-0031
    at: 2026-11-18T12:57:37Z
---

# MS-0107 S-0031 holds S-0010 on overlap alone: may S-0010 start beside it?

Between S-0010 and S-0031, about `integration/README.md`, `design/system/overview.md`, `design/issues/summary.md`.

## Entries

### 2026-11-18T12:57:04Z flai S-0010
S-0031 holds S-0010 on overlap alone: may S-0010 start beside it?

S-0010, "Portcullis emits authentication events to lookout", is ready, and its claim overlaps S-0031's on `integration/README.md`, `design/system/overview.md`, `design/issues/summary.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> Every login attempt, success, failure, and logout at portcullis is posted to lookout as an analytics event in the shape ADR-0058 defines, so chronicle's auth-funnel report has data.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0031 --remove <path>`, or on the task that names the path, if S-0031 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0107 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0010 can start.
3. Reply with `message_reply` saying why the hold stands: S-0010 waits until S-0031 moves to review, is cancelled, or is sent back.

### 2026-11-18T12:57:37Z agent-S-0031 S-0031
S-0031 shares `integration/README.md`, `design/system/overview.md`, `design/issues/summary.md` with S-0010, split so:

> S-0031's changes are apart from S-0010's.
> - `integration/README.md`: S-0031 changes only the "What this is" paragraph that says the repository is registered with signet, steps 6 and 7 under "Provisioning + deployment flow", and the "Live verification status" lines on the GitHub repository. S-0010 changes any other section, such as the golden-path scenario's.
> - `design/system/overview.md`: S-0031 changes only the integration row of the Parts table and the "Configuration and secrets" and "Local environment" rows of Cross-cutting. S-0010 edits portcullis's and lookout's rows, the State section, or anything else.
> - `design/issues/summary.md`: S-0031 changes it only through flai's regeneration when it closes I-0014. S-0010 may change it freely.
> Whichever story lands second keeps both sides.

The overlap between the two on them no longer holds (ADR-0134).
