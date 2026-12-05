---
id: S-0074
type: story
nature: improvement
title: Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails
status: done
owner: bytepunx
created: 2026-12-02T17:45:50Z
updated: 2026-12-05T23:39:34Z
transitions:
  - to: ready
    at: 2026-12-05T19:36:04Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-05T19:36:09Z
    by: agent-S-0074
  - to: review
    at: 2026-12-05T20:36:23Z
    by: agent-S-0074
  - to: done
    at: 2026-12-05T23:39:34Z
    by: bytepunx
blocked:
  - from: 2026-12-05T19:38:58Z
    until: 2026-12-05T20:07:49Z
    reason: awaiting the operator on TH-0147
tags: [tower, postgres]
touches: [tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/event-stream-timeout.integration.spec.ts, design/tech/tech-stack.md, tower/TESTING.md, design/issues/I-0064-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1887
  priced_by: harness
  turns:
    - day: 2026-12-05
      ceremony: 3
      hand_edits: 1
      work: 69
  models:
    - model: claude-opus-5-5
      input: 202
      output: 37509
      cache_read: 16378108
      cache_write: 228602
      cost: 5.7698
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
      seconds: 167
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 119
          output: 759
          cache_read: 3495953
          cache_write: 521198
          cost: 4.2736
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: bytepunx
    at: 2026-12-05T19:44:50Z
forecast:
  duration: 1h30m
  delivery: 2026-12-06T04:54:00Z
  basis: "Its own forecast of 1h30m; 2nd in the pull order with an in-progress limit of 2, behind S-0072."
  by: flai
  at: 2026-12-05T19:35:55Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:11Z
---
# S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails

## Goal

This story remediates [I-0064](../../../design/issues/I-0064-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md), "Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0064 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0064 is closed with `flai issue close I-0064 --reason` saying what fixed it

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
