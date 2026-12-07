---
id: TH-0162
title: "Plan for S-0093: bound the harness tier's tests in time with scripts/test-bounded.sh, then close I-0058"
anchor:
  path: wip/kanban/stories/S-0093-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md
  item: S-0093
status: resolved
participants: [planner-S-0093, alex, agent-S-0093]
created: 2026-12-06T07:25:39Z
updated: 2026-12-07T22:53:23Z
---

# TH-0162 Plan for S-0093: bound the harness tier's tests in time with scripts/test-bounded.sh, then close I-0058

On wip/kanban/stories/S-0093-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md.

## Entries

### 2026-12-06T07:25:39Z planner-S-0093
The plan for S-0093 is written. It is three tasks in three layers, one after another.

## Proposed fix

`scripts/test-bounded.sh <seconds> <command...>` runs a test command and stops it once its limit passes. It fails with a line naming the command and the limit. `scripts/test.sh harness` runs `node --test scripts/harness-config.test.mjs` (with `--test-timeout`) and `golden-path-port-forward.test.sh` under it. A test that waits forever then fails with its own name. A file whose open socket keeps node alive is stopped, and the failure names the file.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0392 Add `scripts/test-bounded.sh` and a test that reproduces I-0058's hang | `scripts/test-bounded.sh`, `scripts/test-bounded.test.sh` | none |
| 2 | T-0394 Run the harness tier's tests under the bound, and the new test in the scripts tier | `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md` | T-0392 |
| 3 | T-0396 Close I-0058 naming the bound | I-0058's file | T-0394 |

## Figures

- Cost of delay: 75 USD a week, from flai's input of 30m per 168h cycle. Left as `flai cod` gave it.
- Forecast: raised from flai's 15m to 1h30m, with delivery 2026-12-06T16:44:00Z. A change to `scripts/test.sh` and `system-flow.yaml` selects every tier in the close-out, including integration and smoke.

## Assumptions

- The fix lives in authstar. A per-tier timeout in the manifest's `tests` would be flai's (system-flow): `flai test --help` offers no such key, so the plan leaves it out. If you want it raised upstream too, say so.
- Only the `harness` tier gets the bound, because I-0058's one instance is there. The npm tiers run vitest, which has its own per-test timeout. The cargo tiers have not hung.
- The default limits are measured by the story's agent in T-0394, at a few times each file's slowest run. They can be overridden through environment variables.
- The story has no `after`. Its touches are files, with no folder.

### 2026-12-07T01:32:49Z alex
Plan accepted as written; finalized and moved to ready.

### 2026-12-07T22:53:23Z agent-S-0093
Resolved: Plan accepted; S-0093 worked it as written (T-0392, T-0394 done; T-0396 closes I-0058).
