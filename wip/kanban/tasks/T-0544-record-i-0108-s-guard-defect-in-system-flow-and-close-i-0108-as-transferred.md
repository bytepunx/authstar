---
id: T-0544
type: task
nature: improvement
title: Record I-0108's guard defect in system-flow and close I-0108 as transferred, naming the mitigation
status: backlog
parent: S-0128
owner: bytepunx
created: 2026-12-16T06:01:26Z
updated: 2026-12-16T06:01:26Z
transitions: []
stream: S-0128
tags: [workflow, upstream]
touches: [design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md, design/issues/summary.md]
after: [T-0539, T-0541]
---
# T-0544 Record I-0108's guard defect in system-flow and close I-0108 as transferred, naming the mitigation

## Work

Waits for T-0539 and T-0541, because the closing reason names the mitigation they build.

Only with the operator's permission on the plan's thread, as D-0107 asks:

- In system-flow's main checkout (`/home/alex/git/bytepunx/system-flow`), record the defect with `flai issue new --autocommit`: the issue alone, no story, nothing pushed. Carry I-0108's instance from S-0108's T-0447, and the cause: under a sub-agent's rules `flai guard` reads an untracked script named to a shell and refuses its git commands, even read-only ones (`git for-each-ref`, `git cherry`) and `git init` in a temporary folder, while a tracked script under `scripts/` passes unread (ADR-0361). Propose the fix there: judge a script's git commands by the read list and let a non-read-only sub-agent's git commands run in a folder under the temporary folder, or pass a script the story's touches name as a tracked one does.
- Close I-0108 here with `flai issue close I-0108 --reason`, naming system-flow's issue, and the mitigation: the `scripts` tier finds a new script test, and `delegation.md` tells a task sub-agent to test with `flai test`.

Without that permission, stop and say so in your final message.

## Done when

- system-flow has the issue, committed in its main checkout and not pushed.
- I-0108 is closed with a reason naming that issue and the mitigation, and `design/issues/summary.md` lists it closed.

## Notes

Drafted by planner-S-0128. It follows S-0089's T-0411 and S-0079's T-0413 (D-0107).
