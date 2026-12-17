---
id: T-0502
type: task
nature: improvement
title: Close I-0102 naming the template upgrade that added assistant.md
status: done
parent: S-0121
owner: bytepunx
created: 2026-12-16T02:55:31Z
updated: 2026-12-17T12:56:56Z
transitions:
  - to: ready
    at: 2026-12-17T12:56:53Z
    by: agent-S-0121
  - to: in-progress
    at: 2026-12-17T12:56:53Z
    by: agent-S-0121
  - to: done
    at: 2026-12-17T12:56:56Z
    by: agent-S-0121
stream: S-0121
tags: [issues]
touches: [design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/summary.md]
after: [T-0501]
usage:
  source: log
  seconds: 3
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 343
      cache_read: 129198
      cache_write: 6356
      cost: 0.0836
---
# T-0502 Close I-0102 naming the template upgrade that added assistant.md

## Work

Close I-0102 with `flai issue close I-0102 --reason "<reason>"`. The reason names the template release T-0501 applied, says that it added `design/workflows/roles/assistant.md`, and says that unscoped `flai check --strict` on the branch reports no `roles.baseline`.

It waits for T-0501, because the reason names the release that task applies and the check result it records.

## Done when

- I-0102's status is closed, and its reason names the release and the check result.
- `design/issues/summary.md` no longer lists I-0102 as open.
- `flai check --strict` passes on the branch.

## Notes
