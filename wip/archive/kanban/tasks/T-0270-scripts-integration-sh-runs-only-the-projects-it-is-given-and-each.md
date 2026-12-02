---
id: T-0270
type: task
nature: improvement
title: scripts/integration.sh runs only the projects it is given, and each testcontainers suite's baseline at main is recorded
status: done
parent: S-0064
owner: bytepunx
created: 2026-11-28T22:10:38Z
updated: 2026-12-02T18:01:43Z
transitions:
  - to: ready
    at: 2026-12-02T17:46:31Z
    by: agent-S-0064
  - to: in-progress
    at: 2026-12-02T17:46:32Z
    by: agent-S-0064
  - to: done
    at: 2026-12-02T18:01:43Z
    by: agent-S-0064
stream: S-0064
tags: [testing, shell]
touches: [scripts/integration.sh, scripts/README.md]
usage:
  source: log
  seconds: 911
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 31
      output: 6019
      cache_read: 1978716
      cache_write: 34953
      cost: 0.7739
---
# T-0270 scripts/integration.sh runs only the projects it is given, and each testcontainers suite's baseline at main is recorded

## Work

Give `scripts/integration.sh` the argument form `scripts/test.sh` has: `scripts/integration.sh [project...]`. With no argument it runs every project in `INTEGRATION_PROJECTS` (`scripts/lib-projects.sh`), as `make integration` does today. With arguments it runs only those, and refuses a name not in `INTEGRATION_PROJECTS` with exit 2 and the known names, as `test.sh` does. Keep the Docker check and the `node_modules` check per project.

Then, in the worktree after `make install`, run `scripts/integration.sh` for each of chronicle, herald, keep, lookout, and tower, and record in the narrative's `## Decisions` whether each passed and how long it took. The tiers the next task adds run these suites in every close-out that selects them, so a suite that fails at main today must be known first: if one fails, record it with `flai issue new` and say on the plan's thread whether its tier waits for the fix.

Document the argument form in the `integration.sh` row of `scripts/README.md`.

Waits for nothing: it is the first layer.

## Done when

- `scripts/integration.sh tower` runs tower's `npm run test:integration` alone; `scripts/integration.sh` with no argument runs every project in `INTEGRATION_PROJECTS`; `scripts/integration.sh nosuch` exits 2 naming the known projects.
- The narrative records the result and duration of each of the five testcontainers suites at main.
- `scripts/README.md` documents the argument form.

## Notes
