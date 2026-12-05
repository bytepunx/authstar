---
id: S-0087
type: story
nature: improvement
title: Herald's RabbitMQ integration spec failed once at main and passed six runs after
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:34Z
updated: 2026-12-05T20:09:34Z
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
    at: 2026-12-05T20:09:34Z
---
# S-0087 Herald's RabbitMQ integration spec failed once at main and passed six runs after

## Goal

This story remediates [I-0067](../../../design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md), "Herald's RabbitMQ integration spec failed once at main and passed six runs after". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0067 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0067 is closed with `flai issue close I-0067 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0067. time_lost_per_cycle 2m: 2m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-02T18:01:50Z, 3.1 days before this story; under one cycle counts as one).
