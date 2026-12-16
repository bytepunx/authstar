---
id: S-0122
type: story
nature: remediation
title: After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics
status: backlog
owner: alex
created: 2026-12-16T00:03:26Z
updated: 2026-12-16T00:03:26Z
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
    time_lost_per_cycle: 1h
    by: flai
    at: 2026-12-16T00:03:26Z
---
# S-0122 After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics

## Goal

This story remediates [I-0092](../../../design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md), "After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0092 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0092 is closed with `flai issue close I-0092 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0092. time_lost_per_cycle 1h: 30m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-12-08T23:37:38Z, 7 days before this story).
