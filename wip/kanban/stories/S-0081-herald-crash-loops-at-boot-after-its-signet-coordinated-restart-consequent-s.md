---
id: S-0081
type: story
nature: remediation
title: "Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out"
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:32Z
updated: 2026-12-05T20:09:32Z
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
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-12-05T20:09:32Z
---
# S-0081 Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out

## Goal

This story remediates [I-0057](../../../design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md), "Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0057 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0057 is closed with `flai issue close I-0057 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0057. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T22:51:10Z, 6.9 days before this story; under one cycle counts as one).
