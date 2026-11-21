---
id: T-0188
type: task
nature: feature
title: test-kluster-kubeconfig.sh runs in the scripts test tier
status: done
parent: S-0027
owner: alex
created: 2026-11-18T12:59:25Z
updated: 2026-11-18T12:59:55Z
transitions:
  - to: ready
    at: 2026-11-18T12:59:35Z
    by: agent-S-0027
  - to: in-progress
    at: 2026-11-18T12:59:35Z
    by: agent-S-0027
  - to: done
    at: 2026-11-18T12:59:55Z
    by: agent-S-0027
stream: S-0027
tags: []
touches: [scripts/test.sh, system-flow.yaml]
after: [T-0156]
usage:
  source: log
  seconds: 20
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 6
      output: 1093
      cache_read: 724314
      cache_write: 12413
      cost: 0.2642
---

# T-0188 test-kluster-kubeconfig.sh runs in the scripts test tier

## Work

Waits for T-0156: it runs the test T-0156 wrote.

No test tier ran a test under `scripts/`. S-0030 adds a `scripts` tier (9054736, allowed by the operator on TH-0079) and a `scripts` branch in `scripts/test.sh` (271a49d), and the operator asks on MS-0109 that this story's test join it rather than get a tier of its own.

- `scripts/test.sh`: the same `scripts` branch S-0030 writes, word for word, with a line running `scripts/test-kluster-kubeconfig.sh` beside S-0030's, so whichever story lands second keeps both lines.
- `system-flow.yaml`: the same `scripts` tier, written with `flai manifest set tests=...`, its paths adding `scripts/test-kluster-kubeconfig.sh` and `scripts/lib-kluster.sh`.

## Done when

- `flai test` on `scripts/lib-kluster.sh` selects the `scripts` tier, which runs the test and passes
- `shellcheck` and `sh -n` pass on `scripts/test.sh`

## Notes
