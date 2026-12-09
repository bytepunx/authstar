---
id: T-0416
type: task
nature: remediation
title: keep's entitlement-publishing integration spec starts the broker through a helper with S-0087's longer startup timeout
status: done
parent: S-0100
owner: bytepunx
created: 2026-12-07T01:34:28Z
updated: 2026-12-09T00:19:16Z
transitions:
  - to: ready
    at: 2026-12-09T00:06:08Z
    by: agent-S-0100
  - to: in-progress
    at: 2026-12-09T00:06:08Z
    by: agent-S-0100
  - to: done
    at: 2026-12-09T00:19:16Z
    by: agent-S-0100
stream: S-0100
tags: [keep, testing]
touches: [keep/spec/lib/rabbitmq-broker.ts, keep/spec/behavior/rabbitmq-broker.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, keep/TESTING.md]
usage:
  source: log
  seconds: 788
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 51
      output: 7251
      cache_read: 3973491
      cache_write: 38567
      cost: 1.2275
---
# T-0416 keep's entitlement-publishing integration spec starts the broker through a helper with S-0087's longer startup timeout

## Work

Apply S-0087's fix to keep. S-0087's T-0362 found the cause in 21 runs, 2 of which failed. `@testcontainers/rabbitmq` 12.2.1 waits at most 30 s for the log line "Server startup complete". RabbitMQ takes 17–21 s to start alone and 25–32 s with other containers starting at once. Every immediate connect succeeded, so the cause is not a handshake reset. S-0087's narrative `## Decisions` records it. First read the helper and behavior spec S-0087's T-0363 writes under `herald/spec/`.

- Add `keep/spec/lib/rabbitmq-broker.ts`, a copy of herald's helper adapted to keep. It starts the container with herald's startup timeout, 90 s. keep cannot import from herald, and the repository has no shared test package.
- Add `keep/spec/behavior/rabbitmq-broker.spec.ts`, adapted from herald's. It checks that the helper's startup timeout is above the 30 s default and inside the hook's bound.
- In `keep/spec/integration/entitlement-publishing.integration.spec.ts`, the `beforeAll` starts the container through the helper. Raise the hook's bound from 90 s to herald's 120 s, so that the app build and both connects keep room after a slow start.
- Leave `keep/vitest.config.ts` as it is. The failure was the container's own timeout, not the hook's, and herald's config does not change.
- Describe the helper where `keep/TESTING.md` describes `entitlement-publishing.integration.spec.ts`.

This task waits on no other task. It shares no path with T-0415, so the two can run together.

## Done when

- The behavior spec passes, and fails when the helper's startup timeout is 30 s or less.
- `flai test` passes on `keep/spec/lib/rabbitmq-broker.ts`, including the keep and keep-integration tiers.
- The keep-integration tier passes 5 runs in a row, at least 2 of them with another integration suite running at the same time.
- `keep/TESTING.md` names the helper and its startup timeout.

## Notes
