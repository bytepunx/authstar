---
id: T-0187
type: task
nature: feature
title: A scripts test tier in system-flow.yaml runs the scripts' own tests
status: done
parent: S-0030
owner: alex
created: 2026-11-18T12:58:35Z
updated: 2026-11-18T12:58:49Z
transitions:
  - to: ready
    at: 2026-11-18T12:58:44Z
    by: agent-S-0030
  - to: in-progress
    at: 2026-11-18T12:58:44Z
    by: agent-S-0030
  - to: done
    at: 2026-11-18T12:58:49Z
    by: agent-S-0030
stream: S-0030
tags: []
touches: [system-flow.yaml]
after: [T-0152]
usage:
  source: log
  seconds: 5
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 2
      output: 310
      cache_read: 211829
      cache_write: 3898
      cost: 0.0798
---

# T-0187 A scripts test tier in system-flow.yaml runs the scripts' own tests

## Work

Add a `scripts` tier to `system-flow.yaml`'s `tests` with `flai manifest set tests=...`, as S-0018 did and as the operator allowed on TH-0079. Its command is `scripts/test.sh scripts`. Its paths are `scripts/kluster-build.sh`, `scripts/test-kluster-build.sh`, `scripts/test.sh`, and `scripts/lib-projects.sh`. Keep every other tier as it is. Then tell the agents of S-0027 and S-0031, and S-0028 once it starts, that the tier exists, and ask them to add their script tests' paths to it rather than make their own.

This task waits for T-0152, which gave `scripts/test.sh` the `scripts` name the tier calls.

## Done when

- `flai test scripts/kluster-build.sh` selects the `scripts` tier, and the tier passes.
- `flai check --strict` passes on the manifest.

## Notes
