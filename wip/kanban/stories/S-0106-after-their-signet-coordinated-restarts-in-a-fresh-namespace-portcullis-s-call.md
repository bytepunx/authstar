---
id: S-0106
type: story
nature: remediation
title: After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps
status: backlog
owner: bytepunx
created: 2026-12-08T05:30:03Z
updated: 2026-12-08T05:30:03Z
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
    at: 2026-12-08T05:30:03Z
---
# S-0106 After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps

## Goal

This story remediates [I-0084](../../../design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md), "After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0084 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0084 is closed with `flai issue close I-0084 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0084. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T23:15:23Z, 0.3 days before this story; under one cycle counts as one).
