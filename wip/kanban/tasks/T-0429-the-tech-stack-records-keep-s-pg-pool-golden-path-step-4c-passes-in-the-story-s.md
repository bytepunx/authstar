---
id: T-0429
type: task
nature: remediation
title: The tech stack records keep's pg pool, golden-path step 4c passes in the story's namespace, and I-0079 is closed
status: in-progress
parent: S-0101
owner: bytepunx
created: 2026-12-07T04:42:07Z
updated: 2026-12-08T00:08:46Z
transitions:
  - to: ready
    at: 2026-12-07T23:58:55Z
    by: agent-S-0101
  - to: in-progress
    at: 2026-12-07T23:58:55Z
    by: agent-S-0101
stream: S-0101
tags: [keep, postgres, docs]
touches: [design/tech/tech-stack.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md, design/issues/summary.md]
after: [T-0427, T-0428, T-0435]
usage:
  source: log
  seconds: 4103
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 213
      output: 48578
      cache_read: 18896728
      cache_write: 192388
      cost: 6.0706
---
# T-0429 The tech stack records keep's pg pool, golden-path step 4c passes in the story's namespace, and I-0079 is closed

## Work

In `design/tech/tech-stack.md`, under the tower, keep, and herald section, write that keep asks for `consequent-postgres` `^2.1.0` and `pg`. Say that keep opens one pool built by its own `createPgPool` (`keep/src/lib/pg-pool.ts`), a copy of tower's with the same listeners and bounds, and that `server.ts` and the two one-shot jobs hand it to consequent-postgres.

Deploy the story with `flai kluster deploy S-0101 --job` and run its checks with `flai checks run S-0101 --job`. Golden-path step 4c includes the plan mapping after keep's signet restart for the Stripe-key push. It must pass, and keep's log must show no unhandled pg `'error'` exit. Then close I-0079 with `flai issue close I-0079 --reason`, naming the pool, the spec, and the passing checks. Keep `design/issues/summary.md` current.

This task waits for T-0427 and T-0428: the deploy needs the wiring, and the closing reason names the spec.

## Done when

- `design/tech/tech-stack.md` names keep's `createPgPool`.
- The story's kluster checks pass at the branch's head, golden-path step 4c included.
- I-0079 is closed with a reason, and `design/issues/summary.md` lists it as closed.

## Notes
