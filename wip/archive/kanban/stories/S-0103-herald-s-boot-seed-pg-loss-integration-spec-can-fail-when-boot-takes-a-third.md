---
id: S-0103
type: story
nature: remediation
title: "Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped"
status: done
owner: bytepunx
created: 2026-12-07T20:01:47Z
updated: 2026-12-16T02:23:16Z
transitions:
  - to: ready
    at: 2026-12-09T05:17:32Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-16T01:48:11Z
    by: agent-S-0103
  - to: review
    at: 2026-12-16T02:02:10Z
    by: agent-S-0103
  - to: done
    at: 2026-12-16T02:23:16Z
    by: bytepunx
tags: []
topics: [testing]
touches: [herald/spec/integration/boot-seed-pg-loss.integration.spec.ts, herald/TESTING.md, design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md, design/issues/summary.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 858
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 3
      work: 30
  models:
    - model: claude-opus-5-5
      input: 72
      output: 15518
      cache_read: 4129066
      cache_write: 139541
      cost: 2.2528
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
      seconds: 102
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 59
          output: 417
          cache_read: 2030943
          cache_write: 258718
          cost: 2.4617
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
  delivery: 2026-12-16T09:46:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, behind S-0100 and S-0117."
  by: flai
  at: 2026-12-16T00:37:30Z
finalized:
  by: bytepunx
  at: 2026-12-07T20:02:08Z
---
# S-0103 Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped

## Goal

This story remediates [I-0080](../../../design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md), "Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0080 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0080 is closed with `flai issue close I-0080 --reason` saying what fixed it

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
