---
id: T-0578
type: task
nature: research
title: Trace I-0109's cause in flai accept and flai serve's rebase job, and write the cause and a proposed fix into I-0109
status: backlog
parent: S-0129
owner: bytepunx
created: 2026-12-16T06:08:23Z
updated: 2026-12-16T06:08:23Z
transitions: []
stream: S-0129
tags: [workflow, upstream, acceptance]
touches: [design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md]
---
# T-0578 Trace I-0109's cause in flai accept and flai serve's rebase job, and write the cause and a proposed fix into I-0109

## Work

The story's goal asks for a solution proposed from I-0109's instance before anything is built. The defect is in flai, so this task reads, and changes no code.

- Read flai serve's job record for S-0108's acceptance and rebase: `.flai-cache/verify/jobs/S-0108.log`, `S-0108.job.json`, `S-0108.state.json`, and `S-0108.state.log` in the main checkout, and the serve journal around 2026-12-16T05:44Z to 05:46Z.
- Read the code behind `flai accept` step 0 and flai serve's rebase-and-resolve job in system-flow's checkout, `/home/alex/git/bytepunx/system-flow`, read-only.
- Answer three questions:
  1. Why did the acceptance remove S-0108's worktree after its fast-forward but before its move to `done` and its `accept and archive` commit, and what stopped it?
  2. Why did the rebase job run `flai stream sync S-0108` in a folder with no `.git` file, so that git resolved the main checkout?
  3. Why did the sync then count the main checkout's 27 uncommitted `wip/` and `design/digest/` paths as the story worktree's, and send the story back?
- Write the answers, with the file and function in flai for each, and a proposed fix, under a `## Cause` heading in I-0109's file. Leave its instances as they are.

It waits for nothing: it is the first layer.

## Done when

- I-0109's file has a `## Cause` section that answers the three questions, names the flai code behind each, and proposes a fix.
- Nothing outside I-0109's file changed, in this repository or in system-flow's.
- `flai check --strict` and the markdown lint pass on I-0109's file.

## Notes
