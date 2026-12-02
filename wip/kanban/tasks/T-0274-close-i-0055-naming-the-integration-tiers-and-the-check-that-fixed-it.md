---
id: T-0274
type: task
nature: improvement
title: Close I-0055 naming the integration tiers and the check that fixed it
status: done
parent: S-0064
owner: bytepunx
created: 2026-11-28T22:11:09Z
updated: 2026-12-02T18:09:23Z
transitions:
  - to: ready
    at: 2026-12-02T18:09:20Z
    by: agent-S-0064
  - to: in-progress
    at: 2026-12-02T18:09:20Z
    by: agent-S-0064
  - to: done
    at: 2026-12-02T18:09:23Z
    by: agent-S-0064
stream: S-0064
tags: [issues]
touches: [design/issues/I-0055-tower-s-testcontainers-integration-specs-run-in-no-test-tier-so-flai-test-and.md, design/issues/summary.md]
after: [T-0272, T-0273]
usage:
  source: log
  seconds: 3
  estimated: true
  priced_by: harness
  models: []
---
# T-0274 Close I-0055 naming the integration tiers and the check that fixed it

## Work

Run `flai issue close I-0055 --reason "<reason>"` with a reason that names the `<project>-integration` tiers T-0271 added for chronicle, herald, keep, lookout, and tower, the `scripts/integration.sh <project>` command they run, and `scripts/check-integration-tiers.sh`, which T-0272 runs in every test tier so a project's integration specs cannot drop out of the tiers again. Tick criterion 1 and criterion 2 of S-0064 with `flai criteria tick` once each is verified.

Waits for T-0272 and T-0273: the issue closes once the fix, its reproduction, and its docs are in.

## Done when

- I-0055 is closed, its reason naming the tiers and the check.
- `design/issues/summary.md` no longer lists I-0055 as open.
- `flai check --strict` passes.

## Notes
