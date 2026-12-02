---
id: T-0271
type: task
nature: improvement
title: system-flow.yaml declares an integration tier for each testcontainers service, so flai test and the close-out run its spec/integration
status: done
parent: S-0064
owner: bytepunx
created: 2026-11-28T22:10:46Z
updated: 2026-12-02T18:02:15Z
transitions:
  - to: ready
    at: 2026-12-02T18:02:14Z
    by: agent-S-0064
  - to: in-progress
    at: 2026-12-02T18:02:15Z
    by: agent-S-0064
  - to: done
    at: 2026-12-02T18:02:15Z
    by: agent-S-0064
stream: S-0064
tags: [testing, manifest]
touches: [system-flow.yaml]
after: [T-0270]
usage:
  source: log
  seconds: 0
  models: []
---
# T-0271 system-flow.yaml declares an integration tier for each testcontainers service, so flai test and the close-out run its spec/integration

## Work

Add one tier per testcontainers service to the manifest's `tests`, with `flai manifest set tests=...` as S-0018 and S-0030 did (D-0067): `chronicle-integration`, `herald-integration`, `keep-integration`, `lookout-integration`, and `tower-integration`. Each runs `[scripts/integration.sh, <project>]`, `format: plain`, and sits after every behaviour tier, so the cheaper tiers run first.

Give each `paths` that a change to its integration specs or to the code they exercise selects, not the project's docs alone: `<project>/src/**`, `<project>/spec/integration/**`, `<project>/spec/lib/**` where it exists, `<project>/package.json`, `<project>/package-lock.json`, `<project>/vitest.config.ts`, `<project>/tsconfig.json`, with `scripts/integration.sh` and `scripts/lib-projects.sh`. Keep every existing tier and its `paths` as they are.

Leave web and steward out: their `npm test` already runs `test:integration` (D-0065), so their behaviour tier covers it. Leave CI alone: `.github/workflows/ci.yml` runs each project's `npm test`, not `flai test`, so the new tiers do not reach a runner without Docker (D-0008).

Waits for T-0270, whose project argument each tier's command uses.

## Done when

- `flai test tower/spec/integration/readiness.integration.spec.ts` runs the `tower` tier and then `tower-integration`, and passes.
- `flai test <project>-integration` passes for each of the five services, or the failing one is recorded as T-0270 says.
- `flai test tower/TESTING.md` runs `tower` and not `tower-integration`.
- `flai check --strict` passes.

## Notes
