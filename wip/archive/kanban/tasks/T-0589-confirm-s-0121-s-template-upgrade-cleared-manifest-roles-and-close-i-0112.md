---
id: T-0589
type: task
nature: improvement
title: Confirm S-0121's template upgrade cleared manifest.roles and close I-0112
status: done
parent: S-0140
owner: bytepunx
created: 2026-12-17T08:26:42Z
updated: 2026-12-18T19:37:40Z
transitions:
  - to: ready
    at: 2026-12-18T19:37:32Z
    by: agent-S-0140
  - to: in-progress
    at: 2026-12-18T19:37:32Z
    by: agent-S-0140
  - to: done
    at: 2026-12-18T19:37:40Z
    by: agent-S-0140
stream: S-0140
tags: [tooling, system-flow]
touches: [design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md, design/issues/summary.md]
usage:
  source: log
  seconds: 8
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 3
      output: 341
      cache_read: 108222
      cache_write: 7551
      cost: 0.0889
  strategic:
    - kind: orchestrator
      seconds: 15
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 5
          output: 33
          cache_read: 133238
          cache_write: 31356
          cost: 0.1768
---
# T-0589 Confirm S-0121's template upgrade cleared manifest.roles and close I-0112

## Work

S-0140 waits for S-0121, whose `flai upgrade --keep-all` adds `design/workflows/roles/assistant.md`, the role file `roles.assistant` in `system-flow.yaml` needs. This task waits for no other task of the story.

1. Run `flai stream sync S-0140` so the branch holds S-0121's accepted upgrade, and check that `design/workflows/roles/assistant.md` exists.
2. Run unscoped `flai check` in the worktree and look for `manifest.roles` on `system-flow.yaml`. Write what it reports in this task's Notes.
3. With no `manifest.roles` finding, close the issue: `flai issue close I-0112 --reason "<reason>"`, the reason naming S-0121, the template release it applied, and the role file it added.
4. If the finding remains, or `assistant.md` is missing, close nothing. Do not edit `system-flow.yaml`'s `roles` block: it is the operator's. Ask on a thread on S-0140 whether to remove `roles.assistant` or wait for a template release that ships the file, and block the task.

## Done when

- Unscoped `flai check` on the branch reports no `manifest.roles` finding, and the output is in this task's Notes.
- I-0112 is closed with a reason naming S-0121 and the file it added, and `design/issues/summary.md` no longer lists it as open.

## Notes
