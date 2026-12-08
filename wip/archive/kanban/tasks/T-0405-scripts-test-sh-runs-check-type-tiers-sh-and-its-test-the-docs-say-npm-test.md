---
id: T-0405
type: task
nature: remediation
title: scripts/test.sh runs check-type-tiers.sh and its test, the docs say npm test type-checks web and steward, and I-0009 is closed
status: done
parent: S-0096
owner: bytepunx
created: 2026-12-06T07:25:59Z
updated: 2026-12-08T08:37:33Z
transitions:
  - to: ready
    at: 2026-12-08T08:36:42Z
    by: agent-S-0096
  - to: in-progress
    at: 2026-12-08T08:36:42Z
    by: agent-S-0096
  - to: done
    at: 2026-12-08T08:37:33Z
    by: agent-S-0096
stream: S-0096
tags: [scripts, web, steward]
touches: [scripts/test.sh, system-flow.yaml, scripts/README.md, design/tech/sveltekit.md, design/issues/I-0009-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md, design/issues/summary.md]
after: [T-0401, T-0403, T-0404]
usage:
  source: log
  seconds: 51
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 27
      output: 4381
      cache_read: 2048696
      cache_write: 51473
      cost: 0.9029
---
# T-0405 scripts/test.sh runs check-type-tiers.sh and its test, the docs say npm test type-checks web and steward, and I-0009 is closed

## Work

Wire the guard in, as D-0067 says for a shell test under `scripts/`:

- `scripts/test.sh` runs `sh scripts/check-type-tiers.sh` beside `scripts/check-e2e-tiers.sh`, before it selects projects, and runs `scripts/check-type-tiers.test.sh` in its `scripts` arm.
- The `scripts` tier's `paths` in `system-flow.yaml` list `scripts/check-type-tiers.sh` and `scripts/check-type-tiers.test.sh`. Write them with `flai manifest set tests=...`, keeping every other tier and path.
- `scripts/README.md` describes the guard beside `check-e2e-tiers.sh`.
- The Testing bullet of `design/tech/sveltekit.md` says that `npm test` in web and steward runs `npm run check` (`svelte-check`) first, through `pretest`.

Then close the issue with `flai issue close I-0009 --reason`, saying that web's and steward's `pretest` runs `svelte-check`, and that `scripts/check-type-tiers.sh` fails the test tier when a project's `npm test` leaves its `check` out.

Waits for T-0401 and T-0403, because the guard fails every tier until web and steward have their `pretest`. Waits for T-0404, because it wires that task's two scripts.

## Done when

- `flai test scripts/test.sh` passes, and its output shows `check-type-tiers.sh` and `check-type-tiers.test.sh` ran.
- `flai test web/package.json steward/package.json` passes.
- `flai issue show I-0009` reports it closed, with the reason.
- `flai check --strict` and the markdown lint are clean.

## Notes
