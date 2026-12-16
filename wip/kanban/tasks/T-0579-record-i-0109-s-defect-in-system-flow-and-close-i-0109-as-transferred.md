---
id: T-0579
type: task
nature: remediation
title: Record I-0109's defect in system-flow and close I-0109 as transferred
status: backlog
parent: S-0129
owner: bytepunx
created: 2026-12-16T06:08:31Z
updated: 2026-12-16T06:08:31Z
transitions: []
stream: S-0129
tags: [workflow, upstream, acceptance]
touches: [design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md, design/issues/summary.md]
after: [T-0578]
---
# T-0579 Record I-0109's defect in system-flow and close I-0109 as transferred

## Work

D-0107 says a defect in flai is fixed in system-flow, and its issue here is closed as transferred. This task does that transfer, only as the operator's answer on S-0129's plan thread allows.

- With the operator's permission from the plan thread, record the defect as an issue in system-flow's main checkout, `/home/alex/git/bytepunx/system-flow`, with `flai issue new --autocommit`. Carry I-0109's instance and the `## Cause` T-0578 wrote. That commits only the issue file and its `summary.md` there, and pushes nothing. Make no story there.
- Close I-0109 here with `flai issue close I-0109 --reason`, naming system-flow's issue ID and saying the defect is fixed there.
- Without that permission, do neither: block the task with `flai block` and ask on the plan thread.

It waits for T-0578, because the issue it records in system-flow carries the cause T-0578 writes into I-0109.

## Done when

- system-flow's checkout holds a new issue with I-0109's instance and cause, committed alone with its `summary.md` and not pushed.
- I-0109 is closed with a reason naming system-flow's issue, and `design/issues/summary.md` lists it closed.
- `flai check --strict` and the markdown lint pass.

## Notes
