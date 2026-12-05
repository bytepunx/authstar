---
id: S-0095
type: story
nature: improvement
title: Keep's permission check does not compare the token's tenant with the route's tenantSlug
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
    time_lost_per_cycle: 2m
    by: flai
    at: 2026-12-05T23:51:14Z
---
# S-0095 Keep's permission check does not compare the token's tenant with the route's tenantSlug

## Goal

This story remediates [I-0005](../../../design/issues/I-0005-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md), "Keep's permission check does not compare the token's tenant with the route's tenantSlug". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0005 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0005 is closed with `flai issue close I-0005 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0005. time_lost_per_cycle 2m: 10m per occurrence × 1 occurrence ÷ 4.2 cycles of 168h (first reported 2026-11-06T17:53:30Z, 29.2 days before this story).
