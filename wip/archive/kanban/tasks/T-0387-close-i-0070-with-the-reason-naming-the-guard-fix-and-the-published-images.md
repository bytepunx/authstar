---
id: T-0387
type: task
nature: remediation
title: Close I-0070 with the reason naming the guard fix and the published images
status: done
parent: S-0088
owner: bytepunx
created: 2026-12-05T20:14:54Z
updated: 2026-12-07T22:47:45Z
transitions:
  - to: ready
    at: 2026-12-07T22:47:43Z
    by: agent-S-0088
  - to: in-progress
    at: 2026-12-07T22:47:43Z
    by: agent-S-0088
  - to: done
    at: 2026-12-07T22:47:45Z
    by: agent-S-0088
stream: S-0088
tags: [release]
touches: [design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md, design/issues/summary.md]
after: [T-0385, T-0386]
usage:
  source: log
  seconds: 2
  estimated: true
  priced_by: harness
  models: []
---
# T-0387 Close I-0070 with the reason naming the guard fix and the published images

## Work

Close the issue with `flai issue close I-0070 --reason "<reason>"` in the story's worktree. The reason names the cause (the `--require-images` check skipped every service and never read the hook), the fix of T-0381 and T-0384 (an anonymous check of all nine default images, before any skip, waiting up to 1200 s), and the images T-0385 published and confirmed.

Waits for T-0385, since the issue is fixed only once its images pull, and T-0386, so the closing commit follows the documents it links.

## Done when

- `flai issue show I-0070` reports it closed with that reason, and `design/issues/summary.md` no longer lists it open.
- `flai check --strict` is clean for the story.

## Notes
