---
id: S-0103
type: story
nature: remediation
title: "Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped"
status: backlog
owner: bytepunx
created: 2026-12-07T20:01:47Z
updated: 2026-12-07T22:17:50Z
transitions: []
tags: []
topics: [testing]
touches: [herald/spec/integration/boot-seed-pg-loss.integration.spec.ts, herald/TESTING.md, design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md, design/issues/summary.md]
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
      seconds: 132
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 84
          output: 13949
          cache_read: 3280280
          cache_write: 143321
          cost: 2.0072
    - kind: orchestrator
      seconds: 33
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 28
          output: 233
          cache_read: 918440
          cache_write: 131457
          cost: 1.1309
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-07T20:01:47Z
  value: 12.5
  by: planner-S-0103
  at: 2026-12-07T22:17:33Z
forecast:
  duration: 45m
  delivery: 2026-12-08T07:22:00Z
  basis: "flai forecast's 14m (135 s per size unit, size 6) raised to 45m for T-0433's 10 runs of the herald integration tier and the close-out, as S-0087's like fix took 28m; delivery is flai's 06:51Z moved by the 31m added."
  by: planner-S-0103
  at: 2026-12-07T22:17:33Z
finalized:
  by: bytepunx
  at: 2026-12-07T20:02:08Z
---
# S-0103 Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped

## Goal

This story remediates [I-0080](../../../design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md), "Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0080 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0080 is closed with `flai issue close I-0080 --reason` saying what fixed it

## Tasks
- T-0431 Let Postgres come back once in herald's boot-seed-pg-loss spec, and reproduce a boot that takes a third attempt
- T-0432 Describe the boot-seed-pg-loss spec's cases in herald's TESTING.md as the fix leaves them
- T-0433 Run herald's integration tier repeatedly under load and close I-0080

## Notes

Cost of delay inputs set by flai from I-0080. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T01:57:54Z, 0.8 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0080's one instance: the case "boots on a later attempt and seeds the built-in template once" passes `bootConsequent` a `sleep` that runs `DROP EVENT TRIGGER drop_connection_on_template_store` before every retry, so a third attempt drops a trigger already gone and boot rejects with `event trigger ... does not exist`. The same case then also asserts `attempts` equals `[1]`, which a third attempt breaks even once the drop is idempotent. The fix lets Postgres come back once (`DROP EVENT TRIGGER IF EXISTS`, or a drop the sleep runs only on its first call), asserts that boot recovered after attempt 1 and seeded once rather than on exactly attempt 2, and adds a case that forces a third attempt to reproduce the failure. The cause is in the spec alone; `herald/src/lib/boot-consequent.ts` is not expected to change.

Touches, and where each came from:

- `herald/spec/integration/boot-seed-pg-loss.integration.spec.ts`: design, named in I-0080 as the failing spec and line.
- `herald/TESTING.md`: co-change; its entry for the spec counts 3 cases and says boot recovers on attempt 2, which the fix changes.
- `design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md` and `design/issues/summary.md`: criterion 2; `flai issue close` writes both.

`flai touches suggest` listed nothing: the story declared no touches. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Cost of delay 12.50 USD a week, as `flai cod` worked it out from flai's input of 5m lost per 168h cycle at 150 USD an hour. It stands: one instance, and a flaky spec costs a rerun of the herald integration tier.
- Forecast 45m, delivery 2026-12-08T07:22:00Z. `flai forecast` gave 14m (135 s per size unit over 40 done remediation stories, size 6). Raised because T-0433 runs the herald integration tier 10 times, with Postgres and RabbitMQ containers, before the close-out runs it again; S-0087, a like fix to a herald integration spec, took 28m of agent work. Delivery is flai's 06:51Z moved by the 31m added.
