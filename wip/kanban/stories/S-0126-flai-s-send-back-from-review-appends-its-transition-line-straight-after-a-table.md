---
id: S-0126
type: story
nature: remediation
title: flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main
status: backlog
owner: bytepunx
created: 2026-12-16T05:01:02Z
updated: 2026-12-16T05:01:02Z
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
    at: 2026-12-16T05:01:02Z
---
# S-0126 flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main

## Goal

This story remediates [I-0107](../../../design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md), "flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0107 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0107 is closed with `flai issue close I-0107 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0107. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T03:38:12Z, 0.1 days before this story; under one cycle counts as one).
