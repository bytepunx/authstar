---
id: T-0415
type: task
nature: remediation
title: chronicle's RabbitMQ integration spec starts the broker through a helper with S-0087's longer startup timeout
status: done
parent: S-0100
owner: bytepunx
created: 2026-12-07T01:34:09Z
updated: 2026-12-09T00:19:10Z
transitions:
  - to: ready
    at: 2026-12-09T00:06:07Z
    by: agent-S-0100
  - to: in-progress
    at: 2026-12-09T00:06:07Z
    by: agent-S-0100
  - to: done
    at: 2026-12-09T00:19:10Z
    by: agent-S-0100
stream: S-0100
tags: [chronicle, testing]
touches: [chronicle/spec/lib/rabbitmq-broker.ts, chronicle/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/integration/rabbitmq.integration.spec.ts, chronicle/TESTING.md]
usage:
  source: log
  seconds: 783
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 33
      output: 4677
      cache_read: 2562588
      cache_write: 24873
      cost: 0.7917
---
# T-0415 chronicle's RabbitMQ integration spec starts the broker through a helper with S-0087's longer startup timeout

## Work

Apply S-0087's fix to chronicle. S-0087's T-0362 found the cause in 21 runs, 2 of which failed. `@testcontainers/rabbitmq` 12.2.1 waits at most 30 s for the log line "Server startup complete". RabbitMQ takes 17–21 s to start alone and 25–32 s with other containers starting at once. Every immediate connect succeeded, so the cause is not a handshake reset. S-0087's narrative `## Decisions` records it. First read the helper and behavior spec S-0087's T-0363 writes under `herald/spec/`.

- Add `chronicle/spec/lib/rabbitmq-broker.ts`, a copy of herald's helper adapted to chronicle. It starts the container with herald's startup timeout, 90 s. chronicle cannot import from herald, and the repository has no shared test package.
- Add `chronicle/spec/behavior/rabbitmq-broker.spec.ts`, adapted from herald's. It checks that the helper's startup timeout is above the 30 s default and inside the hook's bound.
- In `chronicle/spec/integration/rabbitmq.integration.spec.ts`, the `beforeAll` starts the container through the helper. Raise the hook's bound from 90 s to herald's 120 s, so that the consumer keeps room after a slow start.
- Leave `chronicle/vitest.config.ts` as it is. The failure was the container's own timeout, not the hook's, and herald's config does not change.
- Describe the helper in the integration section of `chronicle/TESTING.md`.

This task waits on no other task. It shares no path with T-0416, so the two can run together.

## Done when

- The behavior spec passes, and fails when the helper's startup timeout is 30 s or less.
- `flai test` passes on `chronicle/spec/lib/rabbitmq-broker.ts`, including the chronicle and chronicle-integration tiers.
- The chronicle-integration tier passes 5 runs in a row, at least 2 of them with another integration suite running at the same time.
- `chronicle/TESTING.md` names the helper and its startup timeout.

## Notes
