---
id: S-0123
type: story
nature: improvement
title: The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092
status: backlog
owner: bytepunx
created: 2026-12-16T00:37:30Z
updated: 2026-12-16T00:37:30Z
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
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-16T00:37:30Z
---
# S-0123 The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092

## Goal

This story remediates [I-0104](../../../design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md), "The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0104 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0104 is closed with `flai issue close I-0104 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0104. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T00:26:18Z, 0 days before this story; under one cycle counts as one).
