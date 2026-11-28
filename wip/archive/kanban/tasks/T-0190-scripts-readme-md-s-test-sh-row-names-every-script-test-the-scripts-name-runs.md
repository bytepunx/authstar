---
id: T-0190
type: task
nature: feature
title: scripts/README.md's test.sh row names every script test the scripts name runs
status: done
parent: S-0030
owner: alex
created: 2026-11-27T23:25:07Z
updated: 2026-11-27T23:25:17Z
transitions:
  - to: ready
    at: 2026-11-27T23:25:11Z
    by: agent-S-0030
  - to: in-progress
    at: 2026-11-27T23:25:11Z
    by: agent-S-0030
  - to: done
    at: 2026-11-27T23:25:17Z
    by: agent-S-0030
stream: S-0030
tags: []
touches: [scripts/README.md]
usage:
  source: log
  seconds: 6
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 5
      output: 903
      cache_read: 667824
      cache_write: 15220
      cost: 0.2734
---

# T-0190 scripts/README.md's test.sh row names every script test the scripts name runs

## Work

After the rebase over S-0027 and S-0028, `scripts/test.sh`'s `scripts` name runs three tests, but the `test.sh` row of `scripts/README.md` still named only `test-kluster-build.sh`. Name all three.

## Done when

- The `test.sh` row names `test-kluster-kubeconfig.sh`, `kluster-teardown.test.sh`, and `test-kluster-build.sh`.

## Notes
