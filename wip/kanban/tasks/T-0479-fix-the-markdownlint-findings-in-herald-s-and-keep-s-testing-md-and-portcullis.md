---
id: T-0479
type: task
nature: remediation
title: Fix the markdownlint findings in herald's and keep's TESTING.md and portcullis's TESTING.md and README.md
status: backlog
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:28:02Z
updated: 2026-12-10T23:28:02Z
transitions: []
stream: S-0117
tags: [ci, docs]
touches: [herald/TESTING.md, keep/TESTING.md, portcullis/TESTING.md, portcullis/README.md]
---
# T-0479 Fix the markdownlint findings in herald's and keep's TESTING.md and portcullis's TESTING.md and README.md

## Work

Four component documents carry 12 findings, as of 2026-12-10:

| File | Findings |
|------|----------|
| `herald/TESTING.md` | MD037 2, MD038 1 |
| `keep/TESTING.md` | MD031 2, MD034 2 |
| `portcullis/TESTING.md` | MD040 3, MD029 1 |
| `portcullis/README.md` | MD040 1 |

Fix each in the document. Change markup only, not the words. Run `scripts/lint-md.sh` after the fix.

S-0099 and S-0100, in progress when this was planned, also touch `keep/TESTING.md`. A one-line markup fix merges beside their changes unless it is on a line they changed. When `flai stream sync` reports a conflict, settle it in the two stories' conversation, as `work-management.md` says.

It waits for no task.

## Done when

- [ ] markdownlint reports 0 findings in the four files
- [ ] `git diff --word-diff` on them shows markup alone
- [ ] `flai check --strict` passes

## Notes

Drafted by planner-S-0117.
