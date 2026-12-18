---
id: D-0187
title: flai guard refuses a task sub-agent's sh run of a script under its own task that runs git commands, even read-only ones, so the story's agent runs that script's test itself (I-0108)
kind: cause
sources: [I-0108, S-0108, S-0141, T-0592]
topics: [workflow, testing, all]
paths: [scripts/]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0187 flai guard refuses a task sub-agent's sh run of a script under its own task that runs git commands, even read-only ones, so the story's agent runs that script's test itself (I-0108)

S-0108 gave T-0447, a new shell check and its test, to a fork sub-agent. The sub-agent wrote `scripts/check-accepted-landed.sh` and its test. flai guard then refused it `sh scripts/check-accepted-landed.test.sh`, whose test runs `git init` in a mktemp directory, and `sh scripts/check-accepted-landed.sh`, which runs `git for-each-ref` and `git cherry`, both read-only. It also refused a chained `chmod +x`.

S-0108's narrative records: "T-0447's fork sub-agent could not run its own scripts (flai guard refused them, recorded as I-0108); the story's agent ran the test, fixed case 4's `git cherry-pick -q` (no such option) and saw all six cases pass." flai test gave no evidence either, because no tier selected the new paths until the next task wired them into the scripts tier.

So while I-0108 is open, a task sub-agent hands back a script that runs git untested. The story's agent runs its test before closing the task, or keeps the task itself. S-0128 remediates I-0108.

S-0141 (accepted 2026-12-18) planned for it. Its layer-1 sub-agents wrote merge drivers whose tests flai guard let them run with `sh`, since the scripts tier did not select those tests yet. T-0592's test replays a rebase through git in a temporary repository, so its agent kept that task: "T-0592 was done by me, not a sub-agent: its test is git commands throughout, which flai guard refuses to task sub-agents (I-0108, bumped)."

Source: I-0108 (`design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md`); S-0108 (`wip/archive/agents/S-0108.md` § Decisions); S-0141 (`wip/archive/agents/S-0141.md` § Decisions), T-0592.
