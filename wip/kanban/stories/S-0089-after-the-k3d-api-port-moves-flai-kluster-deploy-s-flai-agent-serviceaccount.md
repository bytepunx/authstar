---
id: S-0089
type: story
nature: remediation
title: After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:35Z
updated: 2026-12-05T20:09:35Z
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
    time_lost_per_cycle: 40m
    by: flai
    at: 2026-12-05T20:09:35Z
---
# S-0089 After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed

## Goal

This story remediates [I-0074](../../../design/issues/I-0074-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md), "After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0074 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0074 is closed with `flai issue close I-0074 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0074. time_lost_per_cycle 40m: 40m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-04T21:08:44Z, 1 day before this story; under one cycle counts as one).
