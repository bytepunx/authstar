---
id: T-0502
type: task
nature: improvement
title: Close I-0102 naming the template upgrade that added assistant.md
status: backlog
parent: S-0121
owner: bytepunx
created: 2026-12-16T02:55:31Z
updated: 2026-12-16T02:55:31Z
transitions: []
stream: S-0121
tags: [issues]
touches: [design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/summary.md]
after: [T-0501]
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
