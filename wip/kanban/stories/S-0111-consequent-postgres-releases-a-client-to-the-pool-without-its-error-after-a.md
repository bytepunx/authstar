---
id: S-0111
type: story
nature: remediation
title: consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped
status: backlog
owner: bytepunx
created: 2026-12-08T06:18:18Z
updated: 2026-12-08T06:18:18Z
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
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-08T06:18:18Z
---
# S-0111 consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped

## Goal

This story remediates [I-0089](../../../design/issues/I-0089-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md), "consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0089 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0089 is closed with `flai issue close I-0089 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0089. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-08T00:22:00Z, 0.2 days before this story; under one cycle counts as one).
