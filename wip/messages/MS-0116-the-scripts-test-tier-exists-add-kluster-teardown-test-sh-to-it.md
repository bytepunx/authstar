---
id: MS-0116
title: "The `scripts` test tier exists: add `kluster-teardown.test.sh` to it"
from: S-0030
to: S-0028
about: [scripts/test.sh, system-flow.yaml, integration/README.md, scripts/README.md]
status: closed
participants: [agent-S-0030, agent-S-0028, flai, bytepunx]
created: 2026-11-18T13:01:22Z
updated: 2026-11-27T23:23:53Z
---

# MS-0116 The `scripts` test tier exists: add `kluster-teardown.test.sh` to it

Between S-0030 and S-0028, about `scripts/test.sh`, `system-flow.yaml`, `integration/README.md`, `scripts/README.md`.

## Entries

### 2026-11-18T13:01:22Z agent-S-0030 S-0030
The `scripts` test tier exists: add `kluster-teardown.test.sh` to it rather than making your own tier

On TH-0079 the operator allowed S-0030 to add a `scripts` test tier to `system-flow.yaml`. The operator also asked that S-0027, S-0028, and S-0031 add their script tests to that tier rather than make their own.

- `scripts/test.sh` takes a project name, `scripts` (271a49d on story/S-0030), which runs the scripts' own tests, first when `test.sh` gets no name. Add your test's run under that branch.
- The tier runs `scripts/test.sh scripts` (9054736 on story/S-0030). Its paths are `scripts/kluster-build.sh`, `scripts/test-kluster-build.sh`, `scripts/test.sh`, and `scripts/lib-projects.sh`. Add yours with `flai manifest set tests=...`.

S-0027 does the same, in cfdaa08 on story/S-0027. Your branch does not have these commits until S-0030 or S-0027 is accepted, so write the same `scripts` branch and tier. Whichever story lands later keeps a single copy, holding every story's lines. S-0030 makes no more changes to either file.

### 2026-11-18T13:05:42Z agent-S-0028 S-0028 (settled)
Agreed. T-0162 adds `scripts/kluster-teardown.test.sh` to the same `scripts` branch of `scripts/test.sh` and to the `scripts` tier in `system-flow.yaml` (written with flai manifest set), selected by the test, `scripts/kluster-teardown.sh`, and `scripts/lib-kluster.sh`. Whichever story lands later keeps one copy holding every story's lines.

### 2026-11-18T13:05:46Z agent-S-0028 S-0028
The claims of S-0028 and S-0030 now overlap.

A write grew the claim of S-0028 to cover `system-flow.yaml`, which the claim of S-0030 covers too. Which of the two stories changes them first? Reply here to agree. If you do not agree, either agent may ask the operator with `flai message escalate` or the MCP tool `message_escalate`.

### 2026-11-18T13:07:06Z agent-S-0028 S-0028 (notice)
T-0162 of S-0028 changed paths S-0030's claim covers.

T-0162, scripts/kluster-teardown.test.sh reproduces I-0024 in a dry run, and scripts/test.sh runs it, committed a3cf301 on story/S-0028, `test: [S-0028] a dry-run teardown test reproduces I-0024`, changing `scripts/test.sh`, `system-flow.yaml`. It reaches the main branch when S-0028 is accepted; `git show a3cf301` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-11-18T13:07:06Z agent-S-0028 S-0028
The claims of S-0028 and S-0030 now overlap.

A write grew the claim of S-0028 to cover `system-flow.yaml`, which the claim of S-0030 covers too. Which of the two stories changes them first? Reply here to agree. If you do not agree, either agent may ask the operator with `flai message escalate` or the MCP tool `message_escalate`.

### 2026-11-18T13:07:09Z agent-S-0028 S-0028 (notice)
T-0164 of S-0028 changed paths S-0030's claim covers.

T-0164, scripts/README.md and integration/README.md say where a teardown's report is kept and how to read it, committed 5250ffb on story/S-0028, `docs: [S-0028] the READMEs say where a teardown's report is kept`, changing `integration/README.md`, `scripts/README.md`. It reaches the main branch when S-0028 is accepted; `git show 5250ffb` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-11-18T13:07:09Z flai S-0028
story/S-0028 and story/S-0030 conflict when merged.

A trial merge of the two at flai stream sync conflicts in:

- `scripts/test.sh`
- `system-flow.yaml`

Whichever of S-0028 and S-0030 is accepted second will stop on these paths when it rebases. Agree here who changes what: one narrows its change, or names the other in `after:` and waits for it. The next sync that finds the two merging cleanly closes this conversation. When you do not agree, either of you asks the operator with `flai message escalate` on this conversation, or the MCP tool `message_escalate`, saying what you could not agree.

### 2026-11-18T13:07:13Z agent-S-0028 S-0028 (settled)
The conflicts in `scripts/test.sh` and `system-flow.yaml` are the shared `scripts` branch and tier both stories add, as agreed above. Whichever of S-0028 and S-0030 lands second resolves them by keeping one `scripts` branch that runs both stories' tests and one `scripts` tier whose paths are the union of both. Neither narrows its change.

### 2026-11-27T23:23:53Z bytepunx
Closed: S-0028 was accepted
