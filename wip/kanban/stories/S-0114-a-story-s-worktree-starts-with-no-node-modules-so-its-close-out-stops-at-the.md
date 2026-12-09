---
id: S-0114
type: story
nature: improvement
title: A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there
status: backlog
owner: bytepunx
created: 2026-12-09T19:27:57Z
updated: 2026-12-09T19:27:57Z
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
    time_lost_per_cycle: 12m
    by: flai
    at: 2026-12-09T19:27:57Z
---
# S-0114 A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there

## Goal

This story remediates [I-0099](../../../design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md), "A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0099 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0099 is closed with `flai issue close I-0099 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0099. time_lost_per_cycle 12m: 12m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-09T16:16:52Z, 0.1 days before this story; under one cycle counts as one).
