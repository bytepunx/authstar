---
id: T-0401
type: task
nature: remediation
title: steward's npm test runs svelte-check first, and what it reports is fixed
status: done
parent: S-0096
owner: bytepunx
created: 2026-12-06T07:25:38Z
updated: 2026-12-08T08:36:33Z
transitions:
  - to: ready
    at: 2026-12-08T08:34:35Z
    by: agent-S-0096
  - to: in-progress
    at: 2026-12-08T08:34:35Z
    by: agent-S-0096
  - to: done
    at: 2026-12-08T08:36:33Z
    by: agent-S-0096
stream: S-0096
tags: [steward]
touches: [steward/package.json]
usage:
  source: log
  seconds: 118
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 3493
      cache_read: 1177268
      cache_write: 27354
      cost: 0.5171
---
# T-0401 steward's npm test runs svelte-check first, and what it reports is fixed

## Work

Run `npm run check` in `steward`. No tier has ever run it there (I-0009), and steward moved to SvelteKit 3 and TypeScript 6 in S-0020. Fix each error and warning it reports in steward's own source or specs, without loosening `tsconfig.json` or silencing a rule. Then add `"pretest": "npm run check"` to `steward/package.json`, as tower and keep have `"pretest": "npm run build"`, so that `npm test` type-checks before vitest and Playwright run.

The files the fixes change cannot be named before the check runs. `task_done` widens the touches with them. Waits for no task: it shares no path with the other first-layer tasks.

## Done when

- `npm run check` in `steward` reports 0 errors and 0 warnings.
- `steward/package.json` has `"pretest": "npm run check"`.
- `flai test steward/package.json` passes, and its output shows `svelte-check` ran.

## Notes
