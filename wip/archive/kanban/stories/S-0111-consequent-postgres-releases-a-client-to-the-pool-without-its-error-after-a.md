---
id: S-0111
type: story
nature: remediation
title: consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped
status: done
owner: bytepunx
created: 2026-12-08T06:18:18Z
updated: 2026-12-17T09:47:55Z
transitions:
  - to: ready
    at: 2026-12-16T06:12:21Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-16T08:44:30Z
    by: agent-S-0111
  - to: review
    at: 2026-12-17T09:10:21Z
    by: agent-S-0111
  - to: done
    at: 2026-12-17T09:47:55Z
    by: bytepunx
blocked:
  - from: 2026-12-16T08:47:04Z
    until: 2026-12-16T08:47:22Z
    reason: awaiting the operator on TH-0202
  - from: 2026-12-16T08:47:41Z
    until: 2026-12-17T08:17:54Z
    reason: awaiting the operator on TH-0268
tags: [keep, tower, herald]
topics: [keep, tower, herald, postgres, node, dependencies]
touches: [keep/package.json, keep/package-lock.json, tower/package.json, tower/package-lock.json, herald/package.json, herald/package-lock.json, keep/spec/integration/boot-warm-pg-loss.integration.spec.ts, keep/TESTING.md, design/tech/tech-stack.md, design/issues/I-0089-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md, design/issues/summary.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3326
  priced_by: harness
  turns:
    - day: 2026-12-16
      test_runs: 3
      work: 20
    - day: 2026-12-17
      ceremony: 1
      test_runs: 1
      work: 37
  models:
    - model: claude-opus-5-5
      input: 140
      output: 28978
      cache_read: 11044210
      cache_write: 384170
      cost: 5.8623
  strategic:
    - kind: planner
      seconds: 14
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 29
          output: 2837
          cache_read: 1503822
          cache_write: 25433
          cost: 0.7155
    - kind: orchestrator
      seconds: 85
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 38
          output: 249
          cache_read: 1146760
          cache_write: 211699
          cost: 1.4559
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-08T06:18:18Z
  value: 25
  by: planner-S-0111
  at: 2026-12-09T00:18:03Z
forecast:
  duration: 1h
  delivery: 2026-12-16T16:13:00Z
  basis: "Its own forecast of 1h; 1st in the pull order with an in-progress limit of 2, behind S-0109."
  by: flai
  at: 2026-12-16T08:44:24Z
finalized:
  by: bytepunx
  at: 2026-12-09T05:17:59Z
---
# S-0111 consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped

## Goal

This story remediates [I-0089](../../../design/issues/I-0089-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md), "consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0089 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0089 is closed with `flai issue close I-0089 --reason` saying what fixed it

## Tasks
- T-0441 Prepare the consequent-postgres patch that releases a client with its error after a failed query, and ask the operator to publish it
- T-0443 Bump consequent-postgres to ^2.1.1 in keep, tower, and herald
- T-0445 Reproduce I-0089 in keep's boot-warm-pg-loss spec with no wait between attempts, and drop its SELECT 1 workaround
- T-0446 Record consequent-postgres 2.1.1 in the tech stack and close I-0089

## Notes

Cost of delay inputs set by flai from I-0089. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-08T00:22:00Z, 0.2 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0089's one instance: consequent-postgres's `onClient` calls `client.release(err)` when the operation rejects, so pg-pool destroys the client rather than pooling a connection Postgres has dropped. It lands upstream, as D-0108 and D-0109 settled for consequent-postgres's pool in S-0049: the patch is written in scratch, the operator publishes 2.1.1, and the three services bump once `npm view` answers it. No git or file dependency, and no runtime shim, meanwhile.

Touches, all files:

| Touch | Source | Why |
|-------|--------|-----|
| `keep/package.json`, `keep/package-lock.json` | design, layout | keep asks for `consequent-postgres` `^2.1.0` (`design/tech/tech-stack.md`); the bump to the patched release |
| `tower/package.json`, `tower/package-lock.json` | design, layout | tower asks for `^2.1.0` and passes its pool through the same `onClient` |
| `herald/package.json`, `herald/package-lock.json` | design, layout | herald asks for `^2.1.0` too |
| `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` | layout | holds the `SELECT 1` round trip and the race comments I-0089 names; the reproducing case goes here |
| `keep/TESTING.md` | layout | its Boot tests entry describes that round trip |
| `design/tech/tech-stack.md` | design | records the version each service asks for and why |
| `design/issues/I-0089-…md`, `design/issues/summary.md` | criteria | `flai issue close` writes both |

`flai touches suggest` listed nothing: the story declared no touches. The patch itself is under the worktree's `bin/S-0111/`, which git ignores, so the story claims no folder.

Forecast: flai gave 28m from 2 criteria and 11 touches. Raised to 1h, because the size does not count the patch and spec in consequent-postgres's own repository, or the reproducing case run against 2.1.0 and the patched release and five times in a row. S-0049 took 41m and S-0101 91m. The delivery adds the 32m to flai's. Neither counts the wait for the operator's npm release.

Cost of delay: flai cod's 25 USD a week stands, from the operator's 10m per cycle at 150 USD an hour. keep's boot retry and its client `'error'` listener cover the race in production, so the cost is the spec's workaround and a rare boot retry, which 10m fits.

No `after`: the story reads nothing another open story writes. S-0103 changes herald's boot-seed-pg-loss spec, not keep's, and the trial merge judges any overlap.
