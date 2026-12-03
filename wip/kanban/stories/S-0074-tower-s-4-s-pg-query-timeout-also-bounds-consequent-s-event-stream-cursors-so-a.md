---
id: S-0074
type: story
nature: improvement
title: Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails
status: backlog
owner: bytepunx
created: 2026-12-02T17:45:50Z
updated: 2026-12-02T18:54:11Z
transitions: []
tags: []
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
    - kind: orchestrator
      seconds: 72
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 47
          output: 313
          cache_read: 1459910
          cache_write: 186084
          cost: 1.7488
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

## Notes
