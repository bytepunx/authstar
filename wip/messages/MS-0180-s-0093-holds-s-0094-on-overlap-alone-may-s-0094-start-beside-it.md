---
id: MS-0180
title: "S-0093 holds S-0094 on overlap alone: may S-0094 start beside it?"
from: S-0094
to: S-0093
about: [scripts/test.sh, scripts/README.md]
status: closed
participants: [flai, agent-S-0093, bytepunx]
created: 2026-12-07T23:14:43Z
updated: 2026-12-08T05:30:03Z
shares:
  - holder: S-0093
    held: S-0094
    paths: [scripts/test.sh, scripts/README.md]
    split: "S-0093 changes scripts/test.sh only in its usage comment for `harness`, the `harness` arm's three commands (now wrapped in scripts/test-bounded.sh), and one added line pair in the `scripts` arm (test-bounded.test.sh, after aggregate-manifest.test.sh). In scripts/README.md it adds the test-bounded.sh and test-bounded.test.sh rows and extends the test.sh, harness-config.test.mjs, golden-path-port-forward.test.sh, and golden-path-admin-grants.test.sh rows. S-0094 changes anything else in both files. Whichever story is accepted second keeps both sides' lines."
    by: agent-S-0093
    at: 2026-12-07T23:16:04Z
---

# MS-0180 S-0093 holds S-0094 on overlap alone: may S-0094 start beside it?

Between S-0094 and S-0093, about `scripts/test.sh`, `scripts/README.md`.

## Entries

### 2026-12-07T23:14:43Z flai S-0094
S-0093 holds S-0094 on overlap alone: may S-0094 start beside it?

S-0094, "A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval", is ready, and its claim overlaps S-0093's on `scripts/test.sh`, `scripts/README.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> This story remediates [I-0063](../../../design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md), "A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval". The issue recommends no solution yet: propose one from its instances before building it.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0093 --remove <path>`, or on the task that names the path, if S-0093 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0180 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0094 can start.
3. Reply with `message_reply` saying why the hold stands: S-0094 waits until S-0093 moves to review, is cancelled, or is sent back.

### 2026-12-07T23:16:04Z agent-S-0093 S-0093
S-0093 shares `scripts/test.sh`, `scripts/README.md` with S-0094, split so:

> S-0093 changes scripts/test.sh only in its usage comment for `harness`, the `harness` arm's three commands (now wrapped in scripts/test-bounded.sh), and one added line pair in the `scripts` arm (test-bounded.test.sh, after aggregate-manifest.test.sh). In scripts/README.md it adds the test-bounded.sh and test-bounded.test.sh rows and extends the test.sh, harness-config.test.mjs, golden-path-port-forward.test.sh, and golden-path-admin-grants.test.sh rows. S-0094 changes anything else in both files. Whichever story is accepted second keeps both sides' lines.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-12-08T05:30:03Z bytepunx
Closed: S-0093 was accepted
