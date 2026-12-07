---
id: T-0410
type: task
nature: remediation
title: When kluster_heal_port heals a moved API port, warn that flai's own later deploy steps still read the stale kept kubeconfig
status: done
parent: S-0089
owner: bytepunx
created: 2026-12-06T08:40:06Z
updated: 2026-12-07T19:56:44Z
transitions:
  - to: ready
    at: 2026-12-07T19:55:37Z
    by: agent-S-0089
  - to: in-progress
    at: 2026-12-07T19:55:37Z
    by: agent-S-0089
  - to: done
    at: 2026-12-07T19:56:44Z
    by: agent-S-0089
stream: S-0089
tags: [kluster, shell, scripts]
touches: [scripts/lib-kluster.sh, scripts/test-kluster-kubeconfig.sh, scripts/README.md, integration/README.md]
usage:
  source: log
  seconds: 67
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 2788
      cache_read: 1533790
      cache_write: 40520
      cost: 0.6868
  strategic:
    - kind: orchestrator
      seconds: 5
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 3
          output: 28
          cache_read: 113124
          cache_write: 26044
          cost: 0.1485
---
# T-0410 When kluster_heal_port heals a moved API port, warn that flai's own later deploy steps still read the stale kept kubeconfig

## Work

The defect I-0074 records is flai's: after `scripts/kluster-deploy.sh` heals a moved k3d API port into `$FLAI_KLUSTER_STATE/kubeconfig`, flai's next step, "making the ServiceAccount flai-agent", reads the kept `.flai-cache/kluster/kubeconfig` and fails. As D-0107 records, the fix goes to system-flow; authstar keeps the kept file unwritten, as S-0027 chose (I-0023's close note).

- In `kluster_heal_port` in `scripts/lib-kluster.sh`, after the existing log line, log a warning that names the kept kubeconfig, says that flai's own steps after the deploy (the `flai-agent` ServiceAccount) still read it and may fail a deploy that passed, and says that the operator's `flai kluster up` writes it again.
- In `scripts/test-kluster-kubeconfig.sh`, assert the warning when the port is healed, and keep the assertion that the kept file is never written.
- In `scripts/README.md` and `integration/README.md`, where they describe the moved port (I-0023), say the same, linking I-0074.

Waits for no task: it is the first layer.

## Done when

- [ ] A healed port logs the warning, naming the kept kubeconfig and `flai kluster up`
- [ ] `scripts/test-kluster-kubeconfig.sh` asserts the warning and still asserts the kept file is unwritten
- [ ] `scripts/README.md` and `integration/README.md` describe the warning and link I-0074
- [ ] `flai test` on the changed paths passes

## Notes

Drafted by the planner for option (A) on TH-0150, which D-0107 settles. If the operator chooses (B) there, this task is rewritten to replace the kept kubeconfig instead.
