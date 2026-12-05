---
id: S-0090
type: story
nature: remediation
title: The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:36Z
updated: 2026-12-05T20:09:36Z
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
    time_lost_per_cycle: 40m
    by: flai
    at: 2026-12-05T20:09:36Z
---
# S-0090 The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed

## Goal

This story remediates [I-0076](../../../design/issues/I-0076-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md), "The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0076 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0076 is closed with `flai issue close I-0076 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0076. time_lost_per_cycle 40m: 40m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-04T23:12:05Z, 0.9 days before this story; under one cycle counts as one).
