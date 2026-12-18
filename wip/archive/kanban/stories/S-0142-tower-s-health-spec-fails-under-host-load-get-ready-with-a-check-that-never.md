---
id: S-0142
type: story
nature: remediation
title: "tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound"
status: done
owner: bytepunx
created: 2026-12-18T17:23:29Z
updated: 2026-12-18T20:46:08Z
transitions:
  - to: ready
    at: 2026-12-18T17:32:25Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-18T20:20:02Z
    by: agent-S-0142
  - to: review
    at: 2026-12-18T20:28:47Z
    by: agent-S-0142
  - to: done
    at: 2026-12-18T20:46:08Z
    by: bytepunx
tags: [tower, tests]
topics: [testing, tower]
touches: [tower/spec/behavior/health.spec.ts, design/issues/I-0114-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 536
  priced_by: harness
  turns:
    - day: 2026-12-18
      ceremony: 1
      work: 21
  subagents:
    - type: fork
      runs: 1
      calls: 14
      cost: 0.9327
      last: 2026-12-18T20:20:58Z
  models:
    - model: claude-opus-5-5
      input: 82
      output: 15461
      cache_read: 4393046
      cache_write: 134346
      cost: 2.2164
  strategic:
    - kind: planner
      seconds: 147
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 38
          output: 12669
          cache_read: 1659237
          cache_write: 93774
          cost: 1.3356
    - kind: orchestrator
      seconds: 145
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 60
          output: 482
          cache_read: 2250826
          cache_write: 414554
          cost: 2.8991
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-18T17:23:29Z
  value: 25
  by: planner-S-0142
  at: 2026-12-18T17:31:18Z
forecast:
  duration: 20m
  delivery: 2026-12-18T21:49:00Z
  basis: "Its own forecast of 20m; 1st in the pull order with an in-progress limit of 2, behind S-0137 and S-0141."
  by: flai
  at: 2026-12-18T19:51:37Z
finalized:
  by: orchestrator
  at: 2026-12-18T17:32:19Z
---
# S-0142 tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound

## Goal

This story remediates [I-0114](../../../design/issues/I-0114-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md), "tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0114 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0114 is closed with `flai issue close I-0114 --reason` saying what fixed it

## Tasks
- T-0594 Judge tower's never-settling /_ready case on vitest fake timers, with a case that reproduces I-0114's host load
- T-0595 Close I-0114 naming the fake-clock health case and the tower-tier runs under load that confirm it

## Notes

Cost of delay inputs set by flai from I-0114. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-18T00:35:01Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed solution, from I-0114's instance: judge the case "GET /_ready answers 503 within its bound naming a check that never settles" in `tower/spec/behavior/health.spec.ts` on vitest fake timers, not on the wall clock. Today the case measures `Date.now()` around `app.inject` and asserts `elapsed < BOUND_MS + 1000`. S-0132's close-out measured 1453 ms while other stories' tiers ran on the host. The fix installs fake timers for `setTimeout`, `clearTimeout`, and `Date` once the app is built. The case then starts the inject and advances the clock by `BOUND_MS - 1`, and the response must not have settled. It advances by 1 more, and the response must be 503 naming `consequent`. So the bound is checked exactly, and host load cannot move it. `runBounded` in `tower/src/lib/readiness.ts` bounds each check with `setTimeout` and measures with `Date.now()`, so fake timers cover it with no change to the source. S-0086 fixed keep's twin, I-0066, the same way in `keep/spec/behavior/slow-request-log.spec.ts`. `tower/spec/behavior/signet-restart-client.spec.ts` already uses `vi.advanceTimersByTimeAsync` in tower. To reproduce the cause, a sibling check busy-waits in real time, as S-0086's `/loaded` route did. On the real clock that case would fail the old assertion. On the fake clock it passes.

Tasks, in two layers:

| Layer | Task | after |
|-------|------|-------|
| 1 | T-0594 moves the never-settling case to fake timers, adds the reproduction case, and runs the tower tier at least five times, two under load | — |
| 2 | T-0595 closes I-0114, citing T-0594's commit and runs | T-0594 |

Touches, and where each came from:

| Path | Source | Why |
|------|--------|-----|
| tower/spec/behavior/health.spec.ts | design | The failing case is here: I-0114's instance names it |
| design/issues/I-0114-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md | design | Criterion 2: `flai issue close` writes it |
| design/issues/summary.md | layout | Regenerated when an issue closes, as for S-0120 |

The story declared no touches. `flai touches suggest` from the spec and `tower/src/lib/readiness.ts` found no file changed with them often enough (1 of 1272 commits). `tower/src/lib/readiness.ts` is left out: fake timers cover its `setTimeout` and `Date.now()`, so it needs no change. `tower/TESTING.md` is left out too: S-0086 made the same fix and changed no TESTING.md. No other service has this spec: a search for the never-settling `/_ready` case found it only in tower. There are no folder touches. The story removes or renames nothing, so there was no `--refs` run.

Figures:

- Forecast 20m, raised from flai's 3m (70 s per size unit × size 2, sized with no touches). The work is one spec case rewritten, a reproduction case added, at least five runs of the tower tier with two under load, the close-out, and the issue close. S-0120 has the same confirm-and-close shape and was forecast 20m. The delivery is flai's, moved later by the 17m added.
- Cost of delay value 25.00 USD a week, as `flai cod` answers: 10m lost per 168h cycle at 150 USD an hour. It stands: until the case stops reading the wall clock, any story whose paths select the tower tier can fail its close-out while other tiers run.
- No `after`: the fix reads nothing another open story writes.
