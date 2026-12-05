---
id: S-0083
type: story
nature: remediation
title: Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:33Z
updated: 2026-12-05T20:09:33Z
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
    at: 2026-12-05T20:09:33Z
---
# S-0083 Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle

## Goal

This story remediates [I-0061](../../../design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md), "Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0061 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0061 is closed with `flai issue close I-0061 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0061. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-29T07:37:21Z, 6.5 days before this story; under one cycle counts as one).
