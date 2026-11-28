---
id: S-0053
type: story
nature: remediation
title: Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500
status: backlog
owner: alex
created: 2026-11-28T04:36:13Z
updated: 2026-11-28T04:36:13Z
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
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-11-28T04:36:13Z
---
# S-0053 Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500

## Goal

This story remediates [I-0051](../../../design/issues/I-0051-tower-stalls-on-post-identities-resolve-after-its-post-provisioning-restart-so.md), "Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0051 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0051 is closed with `flai issue close I-0051 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0051. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T04:36:05Z, 0 days before this story; under one cycle counts as one).
