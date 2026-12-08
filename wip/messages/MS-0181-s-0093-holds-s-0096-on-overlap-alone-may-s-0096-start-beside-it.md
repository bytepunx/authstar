---
id: MS-0181
title: "S-0093 holds S-0096 on overlap alone: may S-0096 start beside it?"
from: S-0096
to: S-0093
about: [scripts/test.sh, scripts/README.md, system-flow.yaml]
status: closed
participants: [flai, agent-S-0093, bytepunx]
created: 2026-12-07T23:14:43Z
updated: 2026-12-08T05:30:03Z
shares:
  - holder: S-0093
    held: S-0096
    paths: [scripts/test.sh, scripts/README.md, system-flow.yaml]
    split: "S-0093 changes scripts/test.sh only in its usage comment for `harness`, the `harness` arm's three commands (now wrapped in scripts/test-bounded.sh), and one added line pair in the `scripts` arm (test-bounded.test.sh). In scripts/README.md it adds the test-bounded.sh and test-bounded.test.sh rows and extends the test.sh and three harness-test rows. In system-flow.yaml it only adds scripts/test-bounded.sh and scripts/test-bounded.test.sh to the `scripts` tier's paths and scripts/test-bounded.sh to the `harness` tier's. S-0096 changes anything else, including new tiers. Whichever story is accepted second keeps both sides, with the union of any tier's paths line (D-0055)."
    by: agent-S-0093
    at: 2026-12-07T23:16:07Z
---

# MS-0181 S-0093 holds S-0096 on overlap alone: may S-0096 start beside it?

Between S-0096 and S-0093, about `scripts/test.sh`, `scripts/README.md`, `system-flow.yaml`.

## Entries

### 2026-12-07T23:14:43Z flai S-0096
S-0093 holds S-0096 on overlap alone: may S-0096 start beside it?

S-0096, "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check", is ready, and its claim overlaps S-0093's on `scripts/test.sh`, `scripts/README.md`, `system-flow.yaml`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> This story remediates [I-0009](../../../design/issues/I-0009-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md), "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check". The issue recommends no solution yet: propose one from its instances before building it.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0093 --remove <path>`, or on the task that names the path, if S-0093 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0181 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0096 can start.
3. Reply with `message_reply` saying why the hold stands: S-0096 waits until S-0093 moves to review, is cancelled, or is sent back.

### 2026-12-07T23:16:07Z agent-S-0093 S-0093
S-0093 shares `scripts/test.sh`, `scripts/README.md`, `system-flow.yaml` with S-0096, split so:

> S-0093 changes scripts/test.sh only in its usage comment for `harness`, the `harness` arm's three commands (now wrapped in scripts/test-bounded.sh), and one added line pair in the `scripts` arm (test-bounded.test.sh). In scripts/README.md it adds the test-bounded.sh and test-bounded.test.sh rows and extends the test.sh and three harness-test rows. In system-flow.yaml it only adds scripts/test-bounded.sh and scripts/test-bounded.test.sh to the `scripts` tier's paths and scripts/test-bounded.sh to the `harness` tier's. S-0096 changes anything else, including new tiers. Whichever story is accepted second keeps both sides, with the union of any tier's paths line (D-0055).

The overlap between the two on them no longer holds (ADR-0134).

### 2026-12-08T05:30:03Z bytepunx
Closed: S-0093 was accepted
