---
id: T-0403
type: task
nature: remediation
title: web's npm test runs svelte-check first, and what it reports is fixed
status: backlog
parent: S-0096
owner: bytepunx
created: 2026-12-06T07:25:43Z
updated: 2026-12-06T07:25:43Z
transitions: []
stream: S-0096
tags: [web]
touches: [web/package.json]
---
# T-0403 web's npm test runs svelte-check first, and what it reports is fixed

## Work

Run `npm run check` in `web`. It was clean on 2026-11-06 (S-0008), but web has moved to SvelteKit 3 and TypeScript 6 since (S-0020). Fix each error and warning it reports in web's own source or specs, without loosening `tsconfig.json` or silencing a rule. Then add `"pretest": "npm run check"` to `web/package.json`, as tower and keep have `"pretest": "npm run build"`, so that `npm test` type-checks before its vitest and Playwright tiers run.

The files the fixes change cannot be named before the check runs. `task_done` widens the touches with them. Waits for no task: it shares no path with the other first-layer tasks.

## Done when

- `npm run check` in `web` reports 0 errors and 0 warnings.
- `web/package.json` has `"pretest": "npm run check"`.
- `flai test web/package.json` passes, and its output shows `svelte-check` ran.

## Notes
