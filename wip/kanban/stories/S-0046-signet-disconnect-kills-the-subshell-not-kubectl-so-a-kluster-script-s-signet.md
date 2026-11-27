---
id: S-0046
type: story
nature: remediation
title: signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it
status: backlog
owner: bytepunx
created: 2026-11-27T23:23:53Z
updated: 2026-11-27T23:23:53Z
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
    time_lost_per_cycle: 4m
    by: flai
    at: 2026-11-27T23:23:53Z
---
# S-0046 signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it

## Goal

This story remediates [I-0043](../../../design/issues/I-0043-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md), "signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0043 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0043 is closed with `flai issue close I-0043 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0043. time_lost_per_cycle 4m: 5m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-18T13:07:24Z, 9.4 days before this story).
