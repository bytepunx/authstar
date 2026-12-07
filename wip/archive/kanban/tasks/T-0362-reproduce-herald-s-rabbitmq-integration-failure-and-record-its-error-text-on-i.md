---
id: T-0362
type: task
nature: research
title: Reproduce herald's RabbitMQ integration failure and record its error text on I-0067
status: done
parent: S-0087
owner: bytepunx
created: 2026-12-05T20:12:49Z
updated: 2026-12-07T01:49:42Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:35Z
    by: agent-S-0087
  - to: in-progress
    at: 2026-12-07T01:32:35Z
    by: agent-S-0087
  - to: done
    at: 2026-12-07T01:49:42Z
    by: agent-S-0087
stream: S-0087
tags: [herald, testing]
touches: [design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md, design/issues/summary.md]
usage:
  source: log
  seconds: 1027
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 44
      output: 9470
      cache_read: 2775650
      cache_write: 63448
      cost: 1.2182
---
# T-0362 Reproduce herald's RabbitMQ integration failure and record its error text on I-0067

## Work

I-0067's only instance has no error text. Find what fails before choosing the fix. This task waits for nothing: it is the first layer.

In the worktree, after `make install`, run `scripts/integration.sh herald` at least 20 times. Tee each run's output to a scratch file outside the repository. Vary the conditions that fit the two candidate causes in the story's `### Planning` notes:

- Run once with a cold image cache: first remove `rabbitmq:3.13-management-alpine` with `docker rmi`.
- Run several times with another suite (`scripts/integration.sh chronicle` or `keep`) running at the same time, to load the host.
- Run once with `npx vitest run spec/integration/rabbitmq.integration.spec.ts` alone. This tells a parallel-start cause apart from a broker-readiness cause.

For each failure, keep the hook or test it came from, the error and its stack, and how long the hook ran. Record the result with `flai issue bump I-0067 --commit`: the number of runs, each condition, and each failure's text. If no run fails, record that, with the conditions tried.

## Done when

- I-0067 has a new instance with the run count, the conditions, and the error text of each failure, or a statement that none failed under those conditions.
- The narrative's `## Decisions` names the cause the evidence points to, and the fix the next task builds.

## Notes
