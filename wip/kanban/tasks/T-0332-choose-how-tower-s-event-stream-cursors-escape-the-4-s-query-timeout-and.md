---
id: T-0332
type: task
nature: research
title: Choose how tower's event-stream cursors escape the 4 s query timeout, and propose it before building
status: done
parent: S-0074
owner: bytepunx
created: 2026-12-04T22:50:15Z
updated: 2026-12-05T20:08:15Z
transitions:
  - to: ready
    at: 2026-12-05T19:36:23Z
    by: agent-S-0074
  - to: in-progress
    at: 2026-12-05T19:36:23Z
    by: agent-S-0074
  - to: done
    at: 2026-12-05T20:08:15Z
    by: agent-S-0074
stream: S-0074
tags: [tower, postgres]
touches: [design/tech/tech-stack.md]
usage:
  source: log
  seconds: 155
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 39
      output: 10468
      cache_read: 1922517
      cache_write: 106202
      cost: 1.4436
---
# T-0332 Choose how tower's event-stream cursors escape the 4 s query timeout, and propose it before building

## Work

S-0074's goal says I-0064 recommends no fix, so propose one before building it. This task waits for nothing.

Read I-0064's instance, `tower/src/lib/pg-pool.ts`, the `createPgPool` call in `tower/src/server.ts`, pg's read timeout (`node_modules/pg/lib/client.js`, around `config.query_timeout || this.connectionParameters.query_timeout`), and consequent-postgres's cursor read (`node_modules/consequent-postgres/dist/events.js`, `getEventStreamFor`).

Weigh at least these options against I-0046's purpose, which is that a query on a dead connection fails in tower before portcullis's 5 s resolve timeout:

- A second pool with no `query_timeout`, used only for event streams. consequent-postgres's `initialize({ pool })` takes one pool for its actor, event, and search stores, so say how the streams alone would get it.
- A per-cursor `query_timeout`. pg reads it from the submitted query before the pool's default, so a cursor could carry a longer bound.
- A per-query timeout inside consequent-postgres, which is an upstream change.
- A server-side `statement_timeout`, which bounds each `FETCH` rather than the whole cursor, with keepalive settings for dead connections.

Choose one. Say why on a thread on S-0074 and wait for the answer before building it. Record the choice and its reason in `design/tech/tech-stack.md`, in the tower paragraph that names I-0064. If the choice is architectural enough for an ADR, write one: `flai task done` adds its path to the touches.

## Done when

- A thread on S-0074 proposes one fix, names the options weighed and why each was rejected, and has the operator's answer.
- `design/tech/tech-stack.md` states the chosen fix and its reason.

## Notes
