---
id: T-0272
type: task
nature: improvement
title: "scripts/check-integration-tiers.sh fails when a project's test:integration runs in no test tier, with a test that reproduces I-0055"
status: done
parent: S-0064
owner: bytepunx
created: 2026-11-28T22:10:56Z
updated: 2026-12-02T18:09:07Z
transitions:
  - to: ready
    at: 2026-12-02T18:04:45Z
    by: agent-S-0064
  - to: in-progress
    at: 2026-12-02T18:04:46Z
    by: agent-S-0064
  - to: done
    at: 2026-12-02T18:09:07Z
    by: agent-S-0064
stream: S-0064
tags: [testing, shell]
touches: [scripts/check-integration-tiers.sh, scripts/check-integration-tiers.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md]
after: [T-0271]
usage:
  source: log
  seconds: 261
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 37
      output: 7184
      cache_read: 2361757
      cache_write: 41719
      cost: 0.9238
---
# T-0272 scripts/check-integration-tiers.sh fails when a project's test:integration runs in no test tier, with a test that reproduces I-0055

## Work

Write `scripts/check-integration-tiers.sh`, modelled on `scripts/check-e2e-tiers.sh` (I-0017): for each project in `INTEGRATION_PROJECTS` with a `test:integration` script, pass when its `npm test` reaches `test:integration` (web, steward) or when a tier in `system-flow.yaml` runs `scripts/integration.sh <project>`, and fail naming each project that has neither. It needs `node`, not `node_modules` or Docker. Let it take the manifest's path as an optional argument, so its test can point it at a fixture.

Write `scripts/check-integration-tiers.test.sh`, POSIX `sh` under `set -eu`, with fixtures in a temporary directory: a manifest with no `tower-integration` tier fails and names tower, which is I-0055 as it stood; the repository's own manifest passes.

Run the check from `scripts/test.sh` next to `check-e2e-tiers.sh`, add its test to the `scripts` arm, and add both files to the `scripts` tier's `paths` in `system-flow.yaml` with `flai manifest set`, as D-0067 says, with `system-flow.yaml` itself so a manifest change runs the check. Add their rows to `scripts/README.md`.

Waits for T-0271: `scripts/test.sh` runs the check before every tier, so wiring it in before the integration tiers exist would fail every tier that runs `test.sh`. It changes `system-flow.yaml` after T-0271 for the same reason.

## Done when

- `scripts/check-integration-tiers.test.sh` passes, and its fixture without `tower-integration` fails the check naming tower.
- `scripts/check-integration-tiers.sh` passes on the repository's manifest.
- `flai test scripts/check-integration-tiers.sh` runs the `scripts` tier and passes.
- `flai check --strict` passes.

## Notes
