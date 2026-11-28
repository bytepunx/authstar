---
id: S-0061
type: story
nature: remediation
title: Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails
status: backlog
owner: alex
created: 2026-11-28T22:01:16Z
updated: 2026-11-28T22:01:16Z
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
    at: 2026-11-28T22:01:16Z
---
# S-0061 Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails

## Goal

This story remediates [I-0056](../../../design/issues/I-0056-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md), "Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0056 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0056 is closed with `flai issue close I-0056 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0056. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T06:11:04Z, 0.7 days before this story; under one cycle counts as one).
