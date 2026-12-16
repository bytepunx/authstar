---
id: S-0129
type: story
nature: remediation
title: flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back
status: backlog
owner: bytepunx
created: 2026-12-16T05:57:48Z
updated: 2026-12-16T05:57:48Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-16T05:57:48Z
---
# S-0129 flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back

## Goal

This story remediates [I-0109](../../../design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md), "flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0109 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0109 is closed with `flai issue close I-0109 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0109. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T05:46:25Z, 0 days before this story; under one cycle counts as one).
