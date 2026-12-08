---
id: S-0096
type: story
nature: remediation
title: "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check"
status: done
owner: bytepunx
created: 2026-12-05T23:51:14Z
updated: 2026-12-08T23:37:20Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:51Z
    by: alex
  - to: in-progress
    at: 2026-12-08T08:33:59Z
    by: agent-S-0096
  - to: review
    at: 2026-12-08T08:50:25Z
    by: agent-S-0096
  - to: in-progress
    at: 2026-12-08T21:10:21Z
    by: bytepunx
  - to: review
    at: 2026-12-08T23:03:05Z
    by: agent-S-0096
  - to: done
    at: 2026-12-08T23:37:20Z
    by: bytepunx
blocked:
  - from: 2026-12-08T21:11:08Z
    until: 2026-12-08T21:11:43Z
    reason: awaiting the operator on TH-0194
tags: [web, steward]
topics: [testing]
touches: [web/package.json, steward/package.json, scripts/check-type-tiers.sh, scripts/check-type-tiers.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, design/tech/sveltekit.md, design/issues/I-0009-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md, design/issues/summary.md, design/issues/I-0091-every-checks-run-on-this-host-is-refused-while-its-configuration-holds-a-host.md, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2997
  priced_by: harness
  turns:
    - day: 2026-12-08
      ceremony: 1
      work: 79
  models:
    - model: claude-opus-5-5
      input: 212
      output: 34848
      cache_read: 16295576
      cache_write: 409421
      cost: 7.182
  strategic:
    - kind: orchestrator
      seconds: 107
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 82
          output: 619
          cache_read: 2605786
          cache_write: 354518
          cost: 3.1714
cost_of_delay:
  inputs:
    time_lost_per_cycle: 1m
    by: flai
    at: 2026-12-05T23:51:14Z
  value: 2.5
  by: planner-S-0096
  at: 2026-12-06T07:25:18Z
forecast:
  duration: 1h
  delivery: 2026-12-08T11:06:00Z
  basis: "Its own forecast of 1h; 1st in the pull order with an in-progress limit of 2, behind S-0092 and S-0094."
  by: flai
  at: 2026-12-08T06:18:18Z
finalized:
  by: alex
  at: 2026-12-07T01:32:51Z
---
# S-0096 No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check

## Goal

This story remediates [I-0009](../../../design/issues/I-0009-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md), "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0009 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0009 is closed with `flai issue close I-0009 --reason` saying what fixed it

## Tasks
- T-0401 steward's npm test runs svelte-check first, and what it reports is fixed
- T-0403 web's npm test runs svelte-check first, and what it reports is fixed
- T-0404 scripts/check-type-tiers.sh fails when an npm project's npm test never reaches its check script, with a test that reproduces I-0009
- T-0405 scripts/test.sh runs check-type-tiers.sh and its test, the docs say npm test type-checks web and steward, and I-0009 is closed

## Notes

Cost of delay inputs set by flai from I-0009. time_lost_per_cycle 1m: 5m per occurrence × 1 occurrence ÷ 4.2 cycles of 168h (first reported 2026-11-06T18:27:17Z, 29.2 days before this story).

### Planning

Proposed fix, from I-0009's one instance (S-0008). tower, keep, herald, lookout, and chronicle type-check in their test tier because their `package.json` has `"pretest": "npm run build"`, which runs `tsc`. web and steward have `"check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json"`, but their `npm test` runs only vitest and Playwright. The fix follows the services' pattern:

- web and steward each get `"pretest": "npm run check"`, so `npm test`, and with it `scripts/test.sh`, `flai test`, `make test`, and the close-out, fails on a type error.
- A new guard, `scripts/check-type-tiers.sh`, fails the test tier when an npm project has a `check` script that its `npm test` never reaches, following `pretest` and the `npm run` steps. It is modelled on `scripts/check-e2e-tiers.sh` (D-0065), and `scripts/test.sh` runs it beside that one.
- Its shell test, `scripts/check-type-tiers.test.sh`, reproduces the cause: a `package.json` shaped as web's is today fails the guard, and one with the `pretest` passes. It joins the `scripts` tier as D-0067 says.

Touches, and where each came from. `flai touches suggest` listed nothing, since the story declared no touches.

| Touch | Source | Why |
|-------|--------|-----|
| `web/package.json`, `steward/package.json` | design (I-0009) | They get the `pretest` |
| `scripts/check-type-tiers.sh`, `scripts/check-type-tiers.test.sh` | layout | The new guard and its test, beside `scripts/check-e2e-tiers.sh` |
| `scripts/test.sh` | layout, D-0067 | Runs the guard, and runs its test in the `scripts` arm |
| `system-flow.yaml` | D-0067 | The `scripts` tier's `paths` list the guard and its test |
| `scripts/README.md` | D-0067 | Documents each check under `scripts/` |
| `design/tech/sveltekit.md` | design | Its Testing bullet says what `npm test` runs |
| `design/issues/I-0009-…md`, `design/issues/summary.md` | criteria | `flai issue close` writes both |

No folder touch was kept. If `svelte-check` reports errors in web or steward, the files that fix them cannot be named yet. `task_done` widens the story's touches with them as their task closes.

Forecast. `flai forecast` gave 38m: 190 s per unit of size over 10 done remediation stories, times size 12. Adjusted to 1h, because steward has never been type-checked, and both apps moved to SvelteKit 3 and TypeScript 6 (S-0020) after web's last clean check. Fixing what `svelte-check` finds is likely more than the touch count predicts. The delivery moves later by the same 22m.

Cost of delay. `flai cod` gave 2.50 USD a week from the 1m time-lost input flai set from I-0009, at 150 USD an hour. It stands as given: the input is the operator's, and nothing in the story gives a reason to change it.

No `after`: the story reads no other story's output.
- 2026-12-08T21:10:21Z: moved to in-progress: Checks won’t run
