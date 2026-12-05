---
id: S-0094
type: story
nature: improvement
title: A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval
status: backlog
owner: bytepunx
created: 2026-12-05T23:39:35Z
updated: 2026-12-05T23:39:35Z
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
    at: 2026-12-05T23:39:35Z
---
# S-0094 A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval

## Goal

This story remediates [I-0063](../../../design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md), "A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0063 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0063 is closed with `flai issue close I-0063 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0063. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-29T14:01:01Z, 6.4 days before this story; under one cycle counts as one).
