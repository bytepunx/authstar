---
id: S-0096
type: story
nature: remediation
title: "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check"
status: backlog
owner: bytepunx
created: 2026-12-05T23:51:14Z
updated: 2026-12-05T23:51:14Z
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
    time_lost_per_cycle: 1m
    by: flai
    at: 2026-12-05T23:51:14Z
---
# S-0096 No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check

## Goal

This story remediates [I-0009](../../../design/issues/I-0009-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md), "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0009 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0009 is closed with `flai issue close I-0009 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0009. time_lost_per_cycle 1m: 5m per occurrence × 1 occurrence ÷ 4.2 cycles of 168h (first reported 2026-11-06T18:27:17Z, 29.2 days before this story).
