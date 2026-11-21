---
id: S-0042
type: story
nature: improvement
title: Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer
status: backlog
owner: bytepunx
created: 2026-11-21T17:32:44Z
updated: 2026-11-21T17:32:44Z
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
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-11-21T17:32:44Z
---
# S-0042 Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer

## Goal

This story remediates [I-0041](../../../design/issues/I-0041-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md), "Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0041 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0041 is closed with `flai issue close I-0041 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0041. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-18T08:51:25Z, 3.4 days before this story; under one cycle counts as one).
