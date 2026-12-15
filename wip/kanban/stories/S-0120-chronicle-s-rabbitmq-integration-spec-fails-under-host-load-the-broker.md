---
id: S-0120
type: story
nature: remediation
title: "chronicle's RabbitMQ integration spec fails under host load: the broker container logs no \"Server startup complete\" within testcontainers' 30 s wait"
status: backlog
owner: bytepunx
created: 2026-12-15T23:58:25Z
updated: 2026-12-15T23:58:25Z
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
    at: 2026-12-15T23:58:25Z
---
# S-0120 chronicle's RabbitMQ integration spec fails under host load: the broker container logs no "Server startup complete" within testcontainers' 30 s wait

## Goal

This story remediates [I-0098](../../../design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md), "chronicle's RabbitMQ integration spec fails under host load: the broker container logs no "Server startup complete" within testcontainers' 30 s wait". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0098 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0098 is closed with `flai issue close I-0098 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0098. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-09T01:32:58Z, 6.9 days before this story; under one cycle counts as one).
