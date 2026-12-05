---
id: S-0074
type: story
nature: improvement
title: Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails
status: backlog
owner: bytepunx
created: 2026-12-02T17:45:50Z
updated: 2026-12-04T22:51:22Z
transitions: []
tags: [tower, postgres]
touches: [tower/src/lib/pg-pool.ts, tower/src/server.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/event-stream-timeout.integration.spec.ts, design/tech/tech-stack.md, tower/TESTING.md, design/issues/I-0064-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 72561
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 183
          output: 17360
          cache_read: 11908244
          cache_write: 95694
          cost: 3.4951
    - kind: orchestrator
      seconds: 142
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 101
          output: 643
          cache_read: 2921245
          cache_write: 437483
          cost: 3.5702
forecast:
  duration: 1h30m
  delivery: 2026-12-07T17:00:00Z
  basis: flai forecast's 18m (107 s per unit over 9 improvement stories, size 10) raised for a design choice, a real-Postgres integration spec, and a 5-minute close-out, plus an operator answer mid-story
  by: planner-S-0074
  at: 2026-12-04T22:51:22Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:11Z
---
# S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails

## Goal

This story remediates [I-0064](../../../design/issues/I-0064-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md), "Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0064 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0064 is closed with `flai issue close I-0064 --reason` saying what fixed it

## Tasks
- T-0332 Choose how tower's event-stream cursors escape the 4 s query timeout, and propose it before building
- T-0333 Build the chosen fix with a real-Postgres test that reads an event stream past the query timeout
- T-0334 Document the as-built fix and close I-0064

## Notes

### Planning

The story declared no touches, so `flai touches suggest` had nothing to start from. Each touch below came from the issue, the design, or the code layout. It names files only, with no folder touches.

| Touch | Source | Why |
|-------|--------|-----|
| `tower/src/lib/pg-pool.ts` | layout | `createPgPool` sets `query_timeout: PG_QUERY_TIMEOUT_MS`, which is the cause I-0064 names |
| `tower/src/server.ts` | layout | gives the one pool to consequent-postgres with `initialize({ pool })`; a second pool or a wrapper is wired here |
| `tower/spec/behavior/pg-pool.spec.ts` | layout | asserts the pool's options and exports |
| `tower/spec/integration/event-stream-timeout.integration.spec.ts` | layout | new real-Postgres spec that reproduces I-0064, beside `pg-connection-loss.integration.spec.ts` |
| `design/tech/tech-stack.md` | design | its tower paragraph says the query timeout bounds consequent's event-stream cursors (I-0064) |
| `tower/TESTING.md` | design | lists the integration specs |
| `design/issues/I-0064-…md`, `design/issues/summary.md` | issue | `flai issue close I-0064` writes them |

`flai touches suggest` on these paths then listed `tower/package.json` and `tower/package-lock.json` (8 of 218 commits each). They are not predicted: they change only if T-0332 chooses an upstream consequent-postgres change, and `flai task done` would add them then. `tower/src/lib/activity-feed.ts` is the stream reader I-0064 names, but no option calls for changing it.

Figures:

- Forecast: `flai forecast` gave 18m, from 107 s per unit of size over 9 done improvement stories at size 10. That median comes from small stories. This one has a design choice weighed against I-0046, a testcontainers spec, and a close-out that alone has taken 4 to 6 minutes. So it is raised to 1h30m of agent time. The delivery of 2026-12-07 allows for S-0071 and S-0072 ahead in the pull order, and for the operator's answer on T-0332's thread.
- Cost of delay: the story has no inputs and no epic, so `flai cod` cannot give a value. TH-0140 asks the operator for the inputs.

No `after`: the story reads no other story's output.
