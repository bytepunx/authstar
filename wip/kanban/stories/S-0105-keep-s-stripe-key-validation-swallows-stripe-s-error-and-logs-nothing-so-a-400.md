---
id: S-0105
type: story
nature: remediation
title: Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed
status: backlog
owner: bytepunx
created: 2026-12-08T00:01:32Z
updated: 2026-12-08T00:01:32Z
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
    at: 2026-12-08T00:01:32Z
---
# S-0105 Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed

## Goal

This story remediates [I-0085](../../../design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md), "Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0085 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0085 is closed with `flai issue close I-0085 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0085. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T23:26:58Z, 0 days before this story; under one cycle counts as one).
