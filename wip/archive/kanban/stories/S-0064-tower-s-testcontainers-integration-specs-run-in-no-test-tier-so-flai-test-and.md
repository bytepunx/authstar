---
id: S-0064
type: story
nature: improvement
title: Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them
status: done
owner: alex
created: 2026-11-28T22:01:16Z
updated: 2026-12-02T19:02:50Z
transitions:
  - to: ready
    at: 2026-11-29T13:31:01Z
    by: alex
  - to: in-progress
    at: 2026-12-02T17:45:31Z
    by: agent-S-0064
  - to: review
    at: 2026-12-02T18:18:25Z
    by: agent-S-0064
  - to: done
    at: 2026-12-02T19:02:50Z
    by: alex
tags: [tower]
topics: [testing, tooling, manifest, integration, node]
touches: [scripts/integration.sh, system-flow.yaml, scripts/check-integration-tiers.sh, scripts/check-integration-tiers.test.sh, scripts/test.sh, scripts/README.md, tower/TESTING.md, keep/TESTING.md, herald/TESTING.md, chronicle/TESTING.md, lookout/TESTING.md, design/tech/testcontainers.md, design/issues/I-0055-tower-s-testcontainers-integration-specs-run-in-no-test-tier-so-flai-test-and.md, design/issues/summary.md, design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1984
  priced_by: harness
  turns:
    - day: 2026-12-02
      test_runs: 2
      work: 44
  models:
    - model: claude-opus-5-5
      input: 182
      output: 35213
      cache_read: 11576728
      cache_write: 204496
      cost: 4.5281
  strategic:
    - kind: planner
      seconds: 71
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 22
          output: 9015
          cache_read: 1081936
          cache_write: 47184
          cost: 0.7743
    - kind: orchestrator
      seconds: 104
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 63
          output: 485
          cache_read: 2019909
          cache_write: 260161
          cost: 2.4396
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-11-28T22:01:16Z
  value: 12.5
  by: planner-S-0064
  at: 2026-11-28T22:11:46Z
forecast:
  duration: 1h
  delivery: 2026-11-29T20:24:00Z
  basis: "Its own forecast of 1h; 2nd in the pull order with an in-progress limit of 2, behind S-0049 and S-0054."
  by: flai
  at: 2026-11-29T13:30:19Z
finalized:
  by: alex
  at: 2026-11-29T13:30:55Z
---
# S-0064 Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them

## Goal

This story remediates [I-0055](../../../design/issues/I-0055-tower-s-testcontainers-integration-specs-run-in-no-test-tier-so-flai-test-and.md), "Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0055 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0055 is closed with `flai issue close I-0055 --reason` saying what fixed it

## Tasks
- T-0270 scripts/integration.sh runs only the projects it is given, and each testcontainers suite's baseline at main is recorded
- T-0271 system-flow.yaml declares an integration tier for each testcontainers service, so flai test and the close-out run its spec/integration
- T-0272 scripts/check-integration-tiers.sh fails when a project's test:integration runs in no test tier, with a test that reproduces I-0055
- T-0273 The five services' TESTING.md and design/tech/testcontainers.md say flai test and the close-out run the integration tier
- T-0274 Close I-0055 naming the integration tiers and the check that fixed it

## Notes

Cost of delay inputs set by flai from I-0055. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T05:24:43Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0055's one instance, which asks for "a tier for the Node services' integration specs (Docker needed)": `scripts/integration.sh` takes project names as `scripts/test.sh` does, and the manifest gets one `<project>-integration` tier per testcontainers service (chronicle, herald, keep, lookout, tower), each running `scripts/integration.sh <project>`, after the behaviour tiers. A new `scripts/check-integration-tiers.sh`, run by `scripts/test.sh` like `check-e2e-tiers.sh` (I-0017, D-0065), fails when a project's `test:integration` runs in no tier; its test reproduces I-0055 with a manifest that lacks `tower-integration`.

The story covers all five services, not tower alone: the cause is the same for each, and the fix is the same lines. web and steward are left out because their `npm test` already runs `test:integration`. CI is unchanged: it runs `npm test`, not `flai test`, so the Docker-needing tiers stay out of it (D-0008). Tiers are written with `flai manifest set`, as D-0067 records.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `scripts/integration.sh` | design (I-0055) | Takes project names, the tiers' command (T-0270) |
| `system-flow.yaml` | design (I-0055) | The new tiers (T-0271), and the check in the `scripts` tier's paths (T-0272) |
| `scripts/check-integration-tiers.sh` | layout | New check, modelled on `scripts/check-e2e-tiers.sh` (T-0272) |
| `scripts/check-integration-tiers.test.sh` | layout | Its test, the reproduction criterion 1 asks for (T-0272) |
| `scripts/test.sh` | layout | Runs the check and its test, as it runs `check-e2e-tiers.sh` (T-0272) |
| `scripts/README.md` | layout | Rows for `integration.sh`'s arguments and the new check (T-0270, T-0272) |
| `tower/TESTING.md`, `keep/TESTING.md`, `herald/TESTING.md`, `chronicle/TESTING.md`, `lookout/TESTING.md` | layout | Each describes its integration tier and how it is run (T-0273) |
| `design/tech/testcontainers.md` | design | Says the integration tier runs through `make integration` alone (T-0273) |
| `design/issues/I-0055-tower-s-testcontainers-integration-specs-run-in-no-test-tier-so-flai-test-and.md` | design (criterion 2) | `flai issue close` writes it (T-0274) |
| `design/issues/summary.md` | layout (criterion 2) | `flai issue close` updates its row (T-0274) |

The story declared no touches. `flai touches suggest` from these paths lists only broad co-changes (tower's `build-app.ts`, older issues), none of which this story changes, so none was taken. `Makefile` and `scripts/lib-projects.sh` stay out: `make integration` keeps calling `scripts/integration.sh` with no argument, and `INTEGRATION_PROJECTS` already lists the five. No folder touch and no `after`: the story reads no other open story's output.

Forecast: `flai forecast` gave 36m (132 s per unit of size over 4 done improvement stories, size 16 from 2 criteria and 14 touches). Raised to 1h: T-0270 and T-0271 run each of the five testcontainers suites at least twice, and a suite that fails at main must be recorded before its tier lands. Delivery stays flai's 2026-12-02T13:50:00Z, which the story's place in the pull order (18th) sets.

Cost of delay: `flai cod` gives 12.50 USD a week from the input flai set from I-0055 (5m lost per 168h cycle at 150 USD an hour). It stands: one occurrence so far, where the agent ran the suite by hand; the larger risk, an integration regression reaching review unseen, has not happened yet.
