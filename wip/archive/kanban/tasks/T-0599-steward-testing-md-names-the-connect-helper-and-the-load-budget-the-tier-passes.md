---
id: T-0599
type: task
nature: remediation
title: steward/TESTING.md names the connect helper and the load budget, the tier passes repeated under simulated load, and I-0115 is closed
status: done
parent: S-0143
owner: bytepunx
created: 2026-12-18T17:34:54Z
updated: 2026-12-18T21:01:47Z
transitions:
  - to: ready
    at: 2026-12-18T20:57:34Z
    by: agent-S-0143
  - to: in-progress
    at: 2026-12-18T20:57:34Z
    by: agent-S-0143
  - to: done
    at: 2026-12-18T21:01:47Z
    by: agent-S-0143
stream: S-0143
tags: [steward, testing]
touches: [steward/TESTING.md, design/issues/I-0115-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md, design/issues/summary.md]
after: [T-0597, T-0598]
usage:
  source: log
  seconds: 253
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 33
      output: 7847
      cache_read: 2011895
      cache_write: 43119
      cost: 0.8772
---
# T-0599 steward/TESTING.md names the connect helper and the load budget, the tier passes repeated under simulated load, and I-0115 is closed

## Work

- In `steward/TESTING.md`, under the e2e tier, say three things: steward renders on the client only, every spec connects through `tests/e2e/connect.ts`, and `playwright.config.ts` sets the test and expect timeouts for a loaded host. Name `connect-under-load.spec.ts` as I-0115's reproduction.
- Run steward's e2e specs repeated, with `npx playwright test --repeat-each 5` in `steward/`, under simulated load. Simulate the load with chromium CPU throttling through a CDP session, or with T-0598's delayed bundle. Do not load the shared host with stress processes: other stories' agents run there. Record the runs and their outcome in the story's Notes.
- Close the issue with `flai issue close I-0115 --reason "<what fixed it>"`, naming the render wait and the timeouts. flai writes the issue file and `design/issues/summary.md`.

This task waits for T-0597 and T-0598: the docs describe their result, and the repeated run covers every spec as T-0597 leaves it, with T-0598's reproduction included.

## Done when

- `steward/TESTING.md` describes the connect helper, the timeouts, and the reproduction spec.
- The repeated run passes, and the story's Notes record it.
- I-0115 is closed with a reason, and `flai check --strict` is clean.

## Notes
