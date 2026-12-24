---
id: T-0515
type: task
nature: remediation
title: Record I-0107's cause in system-flow and close I-0107 as transferred
status: in-progress
parent: S-0126
owner: bytepunx
created: 2026-12-16T05:03:52Z
updated: 2026-12-24T06:04:56Z
transitions:
  - to: ready
    at: 2026-12-22T12:48:33Z
    by: agent-S-0126
  - to: in-progress
    at: 2026-12-24T06:04:56Z
    by: agent-S-0126
stream: S-0126
tags: [workflow, upstream, markdown]
touches: [design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md, design/issues/summary.md]
---
# T-0515 Record I-0107's cause in system-flow and close I-0107 as transferred

## Work

Record I-0107's defect in system-flow, where flai is fixed, then close it here as transferred, as D-0107 says. Do this only once the operator has answered the plan's thread on S-0126 to allow it. Under `safety.md`, that answer is the permission to write in another repository.

1. In system-flow's main checkout, `/home/alex/git/bytepunx/system-flow`, record the issue with `flai issue new --autocommit`. That writes the issue file and `summary.md` and commits only those two, so others' uncommitted changes there stay as they are. Push nothing. The issue carries:
   - the instance from I-0107: S-0102, sent back on TH-0246, with its note under the Figures table, MD058 on main (cfd0a123), and the workaround commit accea9d6;
   - the cause: `Repo.Move` in `flai/internal/workitem/rules.go` writes the reason with `appendNote`, which adds the line straight after the body's last line. After a table that is MD058. After a paragraph it is MD032;
   - the proposed fix: a blank line before the note unless the body already ends in a move note, with a test in `rules_test.go` for Notes that end in a table and in a paragraph.

   Keep bare URLs out of its text (I-0105).
2. Here, close I-0107 with `flai issue close I-0107 --reason`, naming system-flow's issue and the workaround until flai ships the fix.

This is the story's only task, so it waits for none.

## Done when

- system-flow's main checkout has a commit that records the issue, with the cause and the proposed fix, and nothing else of its working tree.
- I-0107 is closed here, and its reason names system-flow's issue.
- `flai check --strict` and the markdown tier pass on the two touched files.

## Notes
