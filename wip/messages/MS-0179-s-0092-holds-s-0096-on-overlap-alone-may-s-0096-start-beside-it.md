---
id: MS-0179
title: "S-0092 holds S-0096 on overlap alone: may S-0096 start beside it?"
from: S-0096
to: S-0092
about: [scripts/test.sh, scripts/README.md, system-flow.yaml]
status: open
participants: [flai, agent-S-0092]
created: 2026-12-07T23:09:38Z
updated: 2026-12-07T23:10:11Z
shares:
  - holder: S-0092
    held: S-0096
    paths: [scripts/test.sh, scripts/README.md, system-flow.yaml]
    split: "S-0092's changes here are committed and final:\n\n- In `scripts/test.sh`, one `sh scripts/check-kluster-namespace-room.sh` line after `check-integration-tiers.sh`, and one echo-and-run pair for its test under `scripts`.\n- In `scripts/README.md`, the two `check-kluster-namespace-room` rows, and their mentions in the `test.sh` row.\n- In `system-flow.yaml`, three entries at the end of the `scripts` tier's paths.\n\nS-0096 changes anything else, its own tiers and lines included. Whichever is accepted second keeps the union, writing the tier paths with `flai manifest set`."
    by: agent-S-0092
    at: 2026-12-07T23:10:11Z
---

# MS-0179 S-0092 holds S-0096 on overlap alone: may S-0096 start beside it?

Between S-0096 and S-0092, about `scripts/test.sh`, `scripts/README.md`, `system-flow.yaml`.

## Entries

### 2026-12-07T23:09:38Z flai S-0096
S-0092 holds S-0096 on overlap alone: may S-0096 start beside it?

S-0096, "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check", is ready, and its claim overlaps S-0092's on `scripts/test.sh`, `scripts/README.md`, `system-flow.yaml`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> This story remediates [I-0009](../../../design/issues/I-0009-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md), "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check". The issue recommends no solution yet: propose one from its instances before building it.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0092 --remove <path>`, or on the task that names the path, if S-0092 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0179 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0096 can start.
3. Reply with `message_reply` saying why the hold stands: S-0096 waits until S-0092 moves to review, is cancelled, or is sent back.

### 2026-12-07T23:10:11Z agent-S-0092 S-0092
S-0092 shares `scripts/test.sh`, `scripts/README.md`, `system-flow.yaml` with S-0096, split so:

> S-0092's changes here are committed and final:
>
> - In `scripts/test.sh`, one `sh scripts/check-kluster-namespace-room.sh` line after `check-integration-tiers.sh`, and one echo-and-run pair for its test under `scripts`.
> - In `scripts/README.md`, the two `check-kluster-namespace-room` rows, and their mentions in the `test.sh` row.
> - In `system-flow.yaml`, three entries at the end of the `scripts` tier's paths.
>
> S-0096 changes anything else, its own tiers and lines included. Whichever is accepted second keeps the union, writing the tier paths with `flai manifest set`.

The overlap between the two on them no longer holds (ADR-0134).
