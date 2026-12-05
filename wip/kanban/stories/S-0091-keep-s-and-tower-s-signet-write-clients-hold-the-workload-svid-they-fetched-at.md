---
id: S-0091
type: story
nature: remediation
title: "Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with \"bad certificate\""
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
    time_lost_per_cycle: 1h10m
    by: flai
    at: 2026-12-05T20:09:36Z
---
# S-0091 Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with "bad certificate"

## Goal

This story remediates [I-0077](../../../design/issues/I-0077-keep-s-and-tower-s-signet-write-clients-hold-the-workload-svid-they-fetched-at.md), "Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with "bad certificate"". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0077 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0077 is closed with `flai issue close I-0077 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0077. time_lost_per_cycle 1h10m: 35m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-12-05T19:18:45Z, 0 days before this story; under one cycle counts as one).
