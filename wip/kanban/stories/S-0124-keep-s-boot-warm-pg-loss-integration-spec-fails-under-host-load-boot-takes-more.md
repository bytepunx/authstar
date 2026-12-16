---
id: S-0124
type: story
nature: remediation
title: "keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)"
status: backlog
owner: bytepunx
created: 2026-12-16T01:50:51Z
updated: 2026-12-16T01:50:51Z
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
    time_lost_per_cycle: 14m
    by: flai
    at: 2026-12-16T01:50:51Z
---
# S-0124 keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)

## Goal

This story remediates [I-0095](../../../design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md), "keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0095 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0095 is closed with `flai issue close I-0095 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0095. time_lost_per_cycle 14m: 7m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-12-09T00:19:28Z, 7.1 days before this story).
