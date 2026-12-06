---
id: S-0089
type: story
nature: remediation
title: After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:35Z
updated: 2026-12-05T20:13:55Z
transitions: []
tags: [kluster, shell, scripts]
topics: [kluster, tooling]
touches: [scripts/lib-kluster.sh, scripts/test-kluster-kubeconfig.sh, integration/README.md, scripts/README.md, design/issues/I-0074-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 38
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 5
          output: 276
          cache_read: 212902
          cache_write: 2363
          cost: 0.067
    - kind: orchestrator
      seconds: 4
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 2
          output: 17
          cache_read: 81234
          cache_write: 17160
          cost: 0.1051
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 40m
    by: flai
    at: 2026-12-05T20:09:35Z
  value: 100
  by: planner-S-0089
  at: 2026-12-05T20:12:32Z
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

### Planning

Where the fix lives is open on TH-0150: (A) flai heals its own kept kubeconfig, with authstar raising the defect in system-flow, or (B) `scripts/lib-kluster.sh` writes the healed port into the kept kubeconfig itself. The tasks and the forecast follow the operator's answer.

Touches, each a file:

| Touch | Source | Why |
| --- | --- | --- |
| `scripts/lib-kluster.sh` | design | `kluster_heal_port` writes the healed copy; (A) logs that flai's later steps still read the kept file, (B) replaces the kept file |
| `scripts/test-kluster-kubeconfig.sh` | co-change | the test of `kluster_heal_port`, which asserts the kept file is never written |
| `integration/README.md` | layout | documents the kept kubeconfig and the moved port (I-0023) |
| `scripts/README.md` | layout | documents the kluster scripts and the moved port |
| `design/issues/I-0074-…` | design | closed by criterion 2 |
| `design/issues/summary.md` | co-change | changes with every issue close |

`flai touches suggest` listed nothing: the story declared no touches.

Cost of delay value 100 USD a week, as `flai cod` worked it out from the input flai set from I-0074 (40m lost per 168h cycle at 150 USD an hour). It stands: one occurrence in one cycle, and the scripts already heal every step but flai's own.
