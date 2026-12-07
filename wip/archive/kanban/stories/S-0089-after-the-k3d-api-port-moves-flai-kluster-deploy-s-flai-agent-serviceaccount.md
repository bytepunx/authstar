---
id: S-0089
type: story
nature: remediation
title: After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed
status: done
owner: bytepunx
created: 2026-12-05T20:09:35Z
updated: 2026-12-07T21:49:13Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:40Z
    by: alex
  - to: in-progress
    at: 2026-12-07T19:55:02Z
    by: agent-S-0089
  - to: review
    at: 2026-12-07T21:36:35Z
    by: agent-S-0089
  - to: done
    at: 2026-12-07T21:49:13Z
    by: bytepunx
tags: [kluster, shell, scripts]
topics: [kluster, tooling, issues]
touches: [scripts/lib-kluster.sh, scripts/test-kluster-kubeconfig.sh, integration/README.md, scripts/README.md, design/issues/I-0074-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1646
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 5
      work: 79
  models:
    - model: claude-opus-5-5
      input: 178
      output: 25808
      cache_read: 14197720
      cache_write: 375083
      cost: 6.3571
  strategic:
    - kind: planner
      seconds: 52
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 10
          output: 1369
          cache_read: 433714
          cache_write: 8916
          cost: 0.1855
    - kind: orchestrator
      seconds: 111
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 74
          output: 496
          cache_read: 2524829
          cache_write: 374841
          cost: 3.1099
cost_of_delay:
  inputs:
    time_lost_per_cycle: 40m
    by: flai
    at: 2026-12-05T20:09:35Z
  value: 100
  by: planner-S-0089
  at: 2026-12-05T20:12:32Z
forecast:
  duration: 45m
  delivery: 2026-12-08T07:30:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, behind S-0083."
  by: flai
  at: 2026-12-07T19:54:56Z
finalized:
  by: alex
  at: 2026-12-07T01:32:40Z
---
# S-0089 After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed

## Goal

This story remediates [I-0074](../../../design/issues/I-0074-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md), "After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The defect I-0074 describes is recorded as an issue in the system-flow project, and until an installed flai fixes it, the deploy warns of it when it heals a moved port, with a test (operator, TH-0150)
- [x] I-0074 is closed as transferred with `flai issue close I-0074 --reason`, naming system-flow's issue and the warning

## Tasks
- T-0410 When kluster_heal_port heals a moved API port, warn that flai's own later deploy steps still read the stale kept kubeconfig
- T-0411 Transfer I-0074 to system-flow and close it as transferred, as D-0107 records

## Notes

Cost of delay inputs set by flai from I-0074. time_lost_per_cycle 40m: 40m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-04T21:08:44Z, 1 day before this story; under one cycle counts as one).

### Planning

Where the fix lives was asked on TH-0150: (A) flai heals its own kept kubeconfig, fixed in system-flow, or (B) `scripts/lib-kluster.sh` writes the healed port into the kept kubeconfig. The operator has not answered. D-0107 is the answer they gave last time for this class: a defect in flai is fixed in system-flow, its issue here is closed as transferred, and the remediation story here is cancelled. The plan follows it, as (A). The failing step is flai's own, and system-flow has no open issue for it: its I-0367, closed by S-0840, made only `flai kluster up` write the kubeconfig again.

Tasks, in two layers:

| Layer | Task | After | Why it waits |
| --- | --- | --- | --- |
| 1 | T-0410 warn, on a healed port, that flai's later steps read the stale kept kubeconfig | none | first layer |
| 2 | T-0411 transfer I-0074 to system-flow and close it as transferred | T-0410 | its close reason names T-0410's warning |

Criterion 1 is met only once an installed flai carries system-flow's fix. TH-0150 asks the operator whether S-0089 is then cancelled, as D-0107's stories were, or kept with criterion 1 reworded.

Touches, each a file:

| Touch | Source | Why |
| --- | --- | --- |
| `scripts/lib-kluster.sh` | design | `kluster_heal_port` logs the warning (T-0410) |
| `scripts/test-kluster-kubeconfig.sh` | co-change | the test of `kluster_heal_port` asserts the warning and that the kept file stays unwritten |
| `integration/README.md` | layout | documents the kept kubeconfig and the moved port (I-0023) |
| `scripts/README.md` | layout | documents the kluster scripts and the moved port |
| `design/issues/I-0074-…` | design | closed as transferred (T-0411) |
| `design/issues/summary.md` | co-change | changes with every issue close |

`flai touches suggest` ranked only paths that co-change with the integration harness, none of which this plan changes; every touch the story declared stays.

Topic `issues` added: T-0411 closes an issue as D-0107 says.

Forecast 45m, delivery 2026-12-06T18:45:00Z. `flai forecast` gave 26m: the median 192 s per unit of size over 11 done remediation stories, times size 8. Raised for T-0411, whose transfer depends on the operator's permission to write system-flow.

Cost of delay value 100 USD a week, as `flai cod` works it out from the input flai set from I-0074 (40m lost per 168h cycle at 150 USD an hour). It stands: one occurrence in one cycle, and the scripts already heal every step but flai's own.
