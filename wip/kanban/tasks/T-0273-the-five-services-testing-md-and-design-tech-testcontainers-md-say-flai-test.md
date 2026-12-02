---
id: T-0273
type: task
nature: improvement
title: The five services' TESTING.md and design/tech/testcontainers.md say flai test and the close-out run the integration tier
status: done
parent: S-0064
owner: bytepunx
created: 2026-11-28T22:11:03Z
updated: 2026-12-02T18:09:10Z
transitions:
  - to: ready
    at: 2026-12-02T18:04:46Z
    by: agent-S-0064
  - to: in-progress
    at: 2026-12-02T18:04:46Z
    by: agent-S-0064
  - to: done
    at: 2026-12-02T18:09:10Z
    by: agent-S-0064
stream: S-0064
tags: [testing, docs]
touches: [tower/TESTING.md, keep/TESTING.md, herald/TESTING.md, chronicle/TESTING.md, lookout/TESTING.md, design/tech/testcontainers.md]
after: [T-0271]
usage:
  source: log
  seconds: 264
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 5676
      cache_read: 1865918
      cache_write: 32960
      cost: 0.7298
---
# T-0273 The five services' TESTING.md and design/tech/testcontainers.md say flai test and the close-out run the integration tier

## Work

In each of `tower/TESTING.md`, `keep/TESTING.md`, `herald/TESTING.md`, `chronicle/TESTING.md`, and `lookout/TESTING.md`, say in the opening paragraph or the `spec/integration` section that the project's `<project>-integration` tier runs `npm run test:integration` through `scripts/integration.sh <project>`, so `flai test` on the paths its tier names and the close-out run it, and that it needs a running Docker daemon. Name the paths that select it as T-0271 wrote them, once, rather than copying the manifest's list.

In `design/tech/testcontainers.md`, say the same in its first paragraph: the integration tier runs through `flai test` and the close-out as well as `make integration`, and still stays out of CI (D-0008). Bump each document's `updated`.

Waits for T-0271, whose tier names and paths it documents. Runs beside T-0272: no path in common.

## Done when

- Each of the five `TESTING.md` files names its integration tier and what selects it.
- `design/tech/testcontainers.md` says `flai test` and the close-out run the tier, and that CI does not.
- `scripts/lint-md.sh` passes on the changed files.

## Notes
