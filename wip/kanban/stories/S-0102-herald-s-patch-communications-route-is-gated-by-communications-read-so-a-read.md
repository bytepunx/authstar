---
id: S-0102
type: story
nature: remediation
title: "Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication"
status: backlog
owner: alex
created: 2026-12-07T04:40:05Z
updated: 2026-12-07T20:02:06Z
transitions: []
tags: [herald]
topics: [authorization]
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
      seconds: 40951
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 610
          output: 29448
          cache_read: 36966602
          cache_write: 234489
          cost: 11.7344
    - kind: orchestrator
      seconds: 29
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 23
          output: 163
          cache_read: 706540
          cache_write: 122655
          cost: 0.8911
finalized:
  by: bytepunx
  at: 2026-12-07T20:02:06Z
---
# S-0102 Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication

## Goal

S-0098's planner noticed that `herald/src/routes/communications.ts` (about line 178) gates its `PATCH` route with `communications:read`, so a token holding only a read grant can change a communication (TH-0176). Gate the write route with the write grant the rest of herald's write routes use, or record why the read grant is intended.

## Acceptance criteria
- [ ] herald's PATCH communications route answers 403 to a token holding only `communications:read`, with a behavior spec, or the story records why the read grant is intended
- [ ] the herald tier passes

## Tasks

## Notes

Raised by the operator on TH-0176.

### Planning

The plan waits on TH-0177. Herald has no write grant for communications: ADR-0051's closed vocabulary lists `communications:read` alone, and `herald/TESTING.md` records the read gate as deliberate. TH-0177 asks which grant gates the retry and for the cost of delay inputs. Its options are a new `communications:manage` (recommended), reusing `communication-types:manage`, or keeping the read gate.

The touches, the tasks, and the figures follow the answer. `flai forecast` gives 5m from size 2 with no touches; that will be reviewed once the touches are known. `flai cod` has no inputs to work from.
