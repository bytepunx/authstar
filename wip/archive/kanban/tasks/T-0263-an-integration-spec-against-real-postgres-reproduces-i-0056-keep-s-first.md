---
id: T-0263
type: task
nature: remediation
title: "An integration spec against real Postgres reproduces I-0056: keep's first checkout.session.completed after a fresh start on an existing database stalls after its write"
status: done
parent: S-0061
owner: bytepunx
created: 2026-11-28T22:04:38Z
updated: 2026-11-28T22:22:38Z
transitions:
  - to: ready
    at: 2026-11-28T22:09:17Z
    by: agent-S-0061
  - to: in-progress
    at: 2026-11-28T22:09:18Z
    by: agent-S-0061
  - to: done
    at: 2026-11-28T22:22:38Z
    by: agent-S-0061
stream: S-0061
tags: [keep, testing]
touches: [keep/spec/integration/webhook-after-restart.integration.spec.ts, keep/TESTING.md]
usage:
  source: log
  seconds: 800
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 102
      output: 23592
      cache_read: 10562045
      cache_write: 136560
      cost: 3.5827
---
# T-0263 An integration spec against real Postgres reproduces I-0056: keep's first checkout.session.completed after a fresh start on an existing database stalls after its write

## Work

Confirm the cause the story's `### Planning` proposes before the fix is built. Write `keep/spec/integration/webhook-after-restart.integration.spec.ts`, modelled on `keep/spec/integration/plan-mappings.integration.spec.ts` (testcontainers Postgres, `consequent-postgres`). It builds keep's app on one database, posts a `checkout.session.completed` with a fake Stripe client and a plan mapping so the handler writes and publishes, closes the app and its consequent, then builds a fresh app and consequent on the same database, as keep's restart under signet's lock does, and posts a second checkout for a new subscription. The spec asserts the second webhook answers 200 within 5 s.

Run it on the unfixed code. When it stalls, find the call it waits on (Postgres `pg_stat_activity` and `pg_locks` from the spec, or a log around each await after `subscription.create` in `keep/src/routes/webhooks.ts`) and name it in the narrative's `## Decisions`. Commit the spec as `it.fails`, so it passes while the stall stands and the fix task turns it into `it`. List the spec and its tier in `keep/TESTING.md`.

When it does not stall, or stalls somewhere the proposal does not name (such as `amqplib` or the sequence provider), say so in `## Decisions` and rewrite the fix task's `## Work` to fix what was found. When no reproduction fits, ask on a thread on the story before the fix task.

This task waits for none.

## Done when

- The spec exists, runs against real Postgres, and its output on the unfixed code is quoted in the narrative.
- The call the first post-restart webhook stalls on is named in `## Decisions`, with what the fix task will change.
- `keep/TESTING.md` lists the spec.

## Notes
