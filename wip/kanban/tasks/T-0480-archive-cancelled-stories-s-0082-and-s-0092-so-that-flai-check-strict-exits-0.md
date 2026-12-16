---
id: T-0480
type: task
nature: remediation
title: Archive cancelled stories S-0082 and S-0092 so that flai check --strict exits 0
status: done
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:28:10Z
updated: 2026-12-16T00:04:24Z
transitions:
  - to: ready
    at: 2026-12-16T00:02:25Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:02:25Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:04:24Z
    by: agent-S-0117
stream: S-0117
tags: [ci]
touches: [wip/kanban/stories/S-0082-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md, wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, wip/agents/S-0092.md, wip/kanban/tasks/T-0393-i-0060-s-instance-is-confirmed-covered-by-s-0085-s-refused-upstream-helper-and.md, wip/kanban/tasks/T-0398-check-kluster-namespace-room-sh-fails-when-the-board-s-in-progress-limit.md, wip/kanban/tasks/T-0400-the-scripts-tier-runs-check-kluster-namespace-room-sh-and-its-test-and-scripts.md, wip/kanban/tasks/T-0402-integration-readme-md-states-that-the-in-progress-limit-stays-at-most-kluster.md, wip/kanban/tasks/T-0406-close-i-0049-with-the-reason-that-the-in-progress-limit-now-stays-within-the.md, wip/kanban/tasks/T-0434-clients-rust-cargo-lock-takes-signet-client-0-7-2-as-portcullis-s-authstar.md]
usage:
  source: log
  seconds: 119
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 849
      cache_read: 294833
      cache_write: 3768
      cost: 0.1047
---
# T-0480 Archive cancelled stories S-0082 and S-0092 so that flai check --strict exits 0

## Work

`flai check --strict`, the workflow's second step, exits 1 on two `item.archive` warnings: S-0082 and S-0092 are cancelled and still on the board. The close-out leaves `item.archive` out, and only `flai archive` in the main checkout clears it (`work-management.md`).

1. Check first whether the operator or the orchestrator has archived them since this was planned: `flai show S-0082` and `flai show S-0092`. If both are archived, record that in the narrative and close this task with nothing changed.
2. Otherwise, in the main checkout, run `flai archive S-0082 S-0092 --dry-run`, then `flai archive S-0082 S-0092`. It moves the stories, their tasks, and S-0092's narrative to `wip/archive/`, and resolves the threads still open on them. Commit the move on main, as acceptance's archive step does.
3. Run `flai check --strict` in the main checkout and confirm it exits 0. A warning `--strict` passes over, such as a `wip.overlap` between two stories in progress, does not fail it.

It waits for no task.

## Done when

- [ ] S-0082 and S-0092 are under `wip/archive/` on main
- [ ] `flai check --strict` in the main checkout exits 0

## Notes

Drafted by planner-S-0117. The plan's thread on S-0117 proposes that the operator archive them at once, since it needs no story.
