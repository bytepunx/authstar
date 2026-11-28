---
id: S-0062
type: story
nature: remediation
title: kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy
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
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-11-28T22:01:16Z
---
# S-0062 kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy

## Goal

This story remediates [I-0053](../../../design/issues/I-0053-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md), "kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0053 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0053 is closed with `flai issue close I-0053 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0053. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T05:03:12Z, 0.7 days before this story; under one cycle counts as one).
