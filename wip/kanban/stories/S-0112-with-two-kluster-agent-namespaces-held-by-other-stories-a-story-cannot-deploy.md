---
id: S-0112
type: story
nature: improvement
title: With two kluster agent namespaces held by other stories, a story cannot deploy before review
status: backlog
owner: bytepunx
created: 2026-12-09T01:07:18Z
updated: 2026-12-09T01:07:18Z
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
    time_lost_per_cycle: 19m
    by: flai
    at: 2026-12-09T01:07:18Z
---
# S-0112 With two kluster agent namespaces held by other stories, a story cannot deploy before review

## Goal

This story remediates [I-0049](../../../design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md), "With two kluster agent namespaces held by other stories, a story cannot deploy before review". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0049 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0049 is closed with `flai issue close I-0049 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0049. time_lost_per_cycle 19m: 10m per occurrence × 3 occurrences ÷ 1.6 cycles of 168h (first reported 2026-11-28T00:37:45Z, 11 days before this story).
