---
id: S-0034
type: story
nature: improvement
title: "herald, keep, and tower throw on a backward wall-clock step in production: node-flakes 2.1.0 refuses clock skew"
status: done
owner: bytepunx
created: 2026-11-15T07:27:56Z
updated: 2026-11-29T08:21:08Z
transitions:
  - to: ready
    at: 2026-11-29T07:23:25Z
    by: bytepunx
  - to: in-progress
    at: 2026-11-29T07:23:32Z
    by: agent-S-0034
  - to: review
    at: 2026-11-29T08:13:53Z
    by: agent-S-0034
  - to: done
    at: 2026-11-29T08:21:08Z
    by: alex
blocked:
  - from: 2026-11-29T07:25:37Z
    until: 2026-11-29T07:46:05Z
    reason: awaiting the operator on TH-0122
  - from: 2026-11-29T07:46:39Z
    until: 2026-11-29T07:53:46Z
    reason: awaiting the operator on TH-0122
tags: [herald, keep, tower, lookout]
topics: [dependencies, testing, node, herald, keep, tower, lookout]
touches: [herald/package.json, herald/package-lock.json, herald/spec/behavior/clock-skew.spec.ts, herald/TESTING.md, keep/package.json, keep/package-lock.json, keep/spec/behavior/clock-skew.spec.ts, keep/TESTING.md, tower/package.json, tower/package-lock.json, tower/spec/behavior/clock-skew.spec.ts, lookout/package.json, lookout/package-lock.json, lookout/spec/unit/clock-skew.spec.ts, design/tech/tech-stack.md, design/issues/I-0033-herald-keep-and-tower-throw-on-a-backward-wall-clock-step-in-production-node.md, design/issues/summary.md, herald/spec/lib/monotonic-clock.ts, herald/vitest.config.ts, keep/spec/lib/monotonic-clock.ts, keep/vitest.config.ts]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1440
  priced_by: harness
  turns:
    - day: 2026-11-29
      ceremony: 1
      test_runs: 5
      hand_edits: 1
      work: 54
  models:
    - model: claude-opus-5-5
      input: 238
      output: 46790
      cache_read: 18220305
      cache_write: 250434
      cost: 6.433
  strategic:
    - kind: planner
      seconds: 194
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 61
          output: 15935
          cache_read: 2638587
          cache_write: 63489
          cost: 1.3546
    - kind: orchestrator
      seconds: 124
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 80
          output: 599
          cache_read: 2266869
          cache_write: 373127
          cost: 2.8576
forecast:
  duration: 2h30m
  delivery: 2026-11-30T22:30:00Z
  basis: "Its own forecast of 2h30m; 2nd in the pull order with an in-progress limit of 4, behind S-0061 and S-0029."
  by: flai
  at: 2026-11-28T23:47:45Z
finalized:
  by: bytepunx
  at: 2026-11-29T07:23:23Z
---
# S-0034 herald, keep, and tower throw on a backward wall-clock step in production: node-flakes 2.1.0 refuses clock skew

## Goal

This story remediates [I-0033](../../../design/issues/I-0033-herald-keep-and-tower-throw-on-a-backward-wall-clock-step-in-production-node.md), "herald, keep, and tower throw on a backward wall-clock step in production: node-flakes 2.1.0 refuses clock skew". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0033 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0033 is closed with `flai issue close I-0033 --reason` saying what fixed it

## Tasks
- T-0209 herald takes node-flakes 2.1.1 and handles a command across a backward clock step
- T-0212 keep takes node-flakes 2.1.1 and makes ids across a backward clock step
- T-0213 tower takes node-flakes 2.1.1 and makes ids across a backward clock step
- T-0214 lookout takes node-flakes 2.1.1 and makes event ids across a backward clock step
- T-0215 Record node-flakes 2.1.1 in the tech stack and close I-0033

## Notes

I-0033's cost "0m" is not a duration longer than zero, so no time_lost_per_cycle was derived from it.

### Planning

Proposed fix, asked on the plan's thread: `node-flakes` (`arobson/node-flakes`, outside this repository) releases 2.1.1, whose generator holds its last time on a backward step and keeps counting instead of throwing. Each service then asks for `^2.1.1`. consequent's own `^2.1.0` range takes 2.1.1 when the lockfile is refreshed, which reaches the generator consequent builds and calls in `enrichEvent`, the one no service can inject.

Touches:

| Touch | Source | Why |
|-------|--------|-----|
| `herald/package.json`, `keep/package.json`, `tower/package.json`, `lookout/package.json` | layout | each asks for `node-flakes` `^2.1.0` today |
| the four `package-lock.json` | layout | each resolves `node-flakes` 2.1.0, its own and consequent's |
| `herald/spec/behavior/clock-skew.spec.ts`, `keep/spec/behavior/clock-skew.spec.ts` | layout | they assert the throw today, so they must change; D-0054 |
| `tower/spec/behavior/clock-skew.spec.ts`, `lookout/spec/unit/clock-skew.spec.ts` | criteria | new specs that reproduce I-0033 (criterion 1) |
| `herald/TESTING.md`, `keep/TESTING.md` | layout | their I-0018 sections explain the monotonic spec clock |
| `design/tech/tech-stack.md` | design | names `node-flakes` |
| `design/issues/I-0033-…md`, `design/issues/summary.md` | criteria | `flai issue close` writes them (criterion 2) |

lookout is in scope though I-0033 names only three services: `lookout/src/lib/build-app.ts` calls `getBase62Provider()` and has the same exposure. `flai touches suggest` found no co-change above 9%, none tied to node-flakes, so none was added. No folder touch is kept. The story has no `after`: the fix it waits on is a release outside this repository, not a story.

Figures:

- Forecast 2h30m, up from flai's 4m, which counted size 2 with no touches. Four lockfile refreshes, four specs each run on 2.1.0 and 2.1.1, and herald's 8-10 minute suite (I-0010) set it. Delivery is flai's queue position plus that time, and holds only once 2.1.1 is published.
- Cost of delay: none written. S-0034 has no inputs and no epic, and the inputs are the operator's; asked on the plan's thread.
