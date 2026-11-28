---
id: T-0275
type: task
nature: feature
title: The golden path, with step 2b, passes in S-0058's kluster namespace
status: in-progress
parent: S-0058
owner: alex
created: 2026-11-28T22:52:52Z
updated: 2026-11-28T23:09:03Z
transitions:
  - to: ready
    at: 2026-11-28T22:53:07Z
    by: agent-S-0058
  - to: in-progress
    at: 2026-11-28T22:53:07Z
    by: agent-S-0058
stream: S-0058
tags: []
after: [T-0249, T-0277]
usage:
  source: log
  seconds: 961
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 117
      output: 1442
      cache_read: 13782969
      cache_write: 35673
      cost: 5.3295
---
# T-0275 The golden path, with step 2b, passes in S-0058's kluster namespace

## Work

Deploy the story branch's head into S-0058's kluster namespace (`kluster_deploy`), then run the checks (`kluster_checks`), and record the passing checks run, with golden-path step 2b's lines, in this task's Notes. Waits for T-0249 so the namespace is deployed at a commit that holds every change, the README included: the deploy refuses an uncommitted worktree. It touches no file unless the run finds a defect, whose fix widens its touches.

## Done when

- A checks run of the golden path, with step 2b, passes in the story's kluster namespace
- Its step 2b lines, and the wsecho application in the deployed portcullis bundle after step 1's domain patch, are in this task's Notes

## Notes
