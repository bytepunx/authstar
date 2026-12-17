---
id: T-0501
type: task
nature: improvement
title: Upgrade the system-flow template from 1.1.24 to its newest release so design/workflows/roles/assistant.md exists
status: done
parent: S-0121
owner: bytepunx
created: 2026-12-16T02:55:26Z
updated: 2026-12-17T12:56:00Z
transitions:
  - to: ready
    at: 2026-12-17T12:55:23Z
    by: agent-S-0121
  - to: in-progress
    at: 2026-12-17T12:55:23Z
    by: agent-S-0121
  - to: done
    at: 2026-12-17T12:56:00Z
    by: agent-S-0121
stream: S-0121
tags: [tooling, system-flow]
touches: [design/workflows/roles/assistant.md, design/workflows/roles/README.md, design/workflows/roles/orchestrator.md, design/workflows/roles/planner.md, design/workflows/roles/curator.md, design/workflows/README.md, design/workflows/board.md, design/workflows/formulas/README.md, design/workflows/formulas/publish.md, design/conventions/delegation.md, design/conventions/git.md, design/conventions/strategic-agents.md, design/conventions/tooling.md, design/conventions/work-management.md, scripts/close-out.sh, opencode.json, ".opencode/plugins/flai-guard.js", system-flow.yaml, system-flow.lock.yaml, design/conventions/continuous-improvement.md]
usage:
  source: log
  seconds: 37
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 1591
      cache_read: 598623
      cache_write: 29449
      cost: 0.3872
---
# T-0501 Upgrade the system-flow template from 1.1.24 to its newest release so design/workflows/roles/assistant.md exists

## Work

I-0102's four instances all name one finding. `design/workflows/roles/assistant.md` is missing, flai 1.122.7 runs the assistant role from the baseline it carries, and `flai check` advises `roles.baseline` with "run flai upgrade to add the file from the template". The project is on template 1.1.24 (`system-flow.yaml`, `system-flow.lock.yaml`). No cached template release up to 1.1.71 ships `assistant.md`, so the release that adds it is newer than 1.1.71.

1. In the story's worktree, run `flai upgrade --dry-run` to see which release it would apply, then `flai upgrade --keep-all` (D-0012: template upgrades run with `--keep-all`, which never overwrites the project's edits). Take the newest release, since any release before it lacks the files the newest flai expects.
2. If the newest release ships no `design/workflows/roles/assistant.md`, stop. Do not write the file by hand: a hand-written baseline file becomes a conflict at the next upgrade, as S-0024 found. Block this task and ask on a thread on S-0121.
3. Record in the narrative's `## Decisions` the release applied, each conflict `--keep-all` kept, and each file the template removed (1.1.71 no longer ships `design/workflows/formulas/publish.md` or `scripts/fetch.sh`), saying whether the upgrade deleted it or left it.
4. Run `flai role definition --write`, so the generated definitions of the changed role files are current, and print the link commands it names for the operator.
5. Widen the touches with `task_done` for any file a release after 1.1.71 changes that the list here does not name.

This task waits for no other: it is the fix.

## Done when

- `system-flow.yaml` and `system-flow.lock.yaml` record the release applied, and `design/workflows/roles/assistant.md` exists from it.
- `flai check --strict`, unscoped, in the worktree reports no `roles.baseline`, where on main it reports one on `design/workflows/roles/assistant.md`. That before and after is the reproduction the story's first criterion asks for: no project code is involved.
- `flai check --strict` and the markdown lint pass on the branch, and the narrative lists the release, the kept conflicts, and the removed files.

## Notes
