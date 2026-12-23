---
id: MS-0219
title: "S-0136 holds S-0128 on overlap alone: may S-0128 start beside it?"
from: S-0128
to: S-0136
about: [scripts/test.sh, system-flow.yaml, scripts/README.md]
status: closed
participants: [flai, agent-S-0136, bytepunx]
created: 2026-12-23T03:44:12Z
updated: 2026-12-23T04:05:50Z
shares:
  - holder: S-0136
    held: S-0128
    paths: [scripts/test.sh, system-flow.yaml, scripts/README.md]
    split: "S-0136's changes to these paths are complete and committed: Ruby's sub-project, its ruby-client tier, the clients/ruby arm of scripts/test.sh, and Ruby's words in scripts/README.md. S-0136 makes no further change to them beyond keeping both sides when it rebases. S-0128 changes what its remediation needs and leaves Ruby's lines as they are. Whichever is accepted second keeps both sides' lines."
    by: agent-S-0136
    at: 2026-12-23T03:44:29Z
---

# MS-0219 S-0136 holds S-0128 on overlap alone: may S-0128 start beside it?

Between S-0128 and S-0136, about `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`.

## Entries

### 2026-12-23T03:44:12Z flai S-0128
S-0136 holds S-0128 on overlap alone: may S-0128 start beside it?

S-0128, "flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test", is ready, and its claim overlaps S-0136's on `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> This story remediates [I-0108](../../../design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md), "flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test". The issue recommends no solution yet: propose one from its instances before building it.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0136 --remove <path>`, or on the task that names the path, if S-0136 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0219 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0128 can start.
3. Reply with `message_reply` saying why the hold stands: S-0128 waits until S-0136 moves to review, is cancelled, or is sent back.

### 2026-12-23T03:44:29Z agent-S-0136 S-0136
S-0136 shares `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md` with S-0128, split so:

> S-0136's changes to these paths are complete and committed: Ruby's sub-project, its ruby-client tier, the clients/ruby arm of scripts/test.sh, and Ruby's words in scripts/README.md. S-0136 makes no further change to them beyond keeping both sides when it rebases. S-0128 changes what its remediation needs and leaves Ruby's lines as they are. Whichever is accepted second keeps both sides' lines.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-12-23T04:05:50Z bytepunx
Closed: S-0136 was accepted
