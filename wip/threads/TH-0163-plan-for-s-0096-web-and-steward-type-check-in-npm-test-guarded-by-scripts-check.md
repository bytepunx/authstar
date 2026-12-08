---
id: TH-0163
title: "Plan for S-0096: web and steward type-check in npm test, guarded by scripts/check-type-tiers.sh"
anchor:
  path: wip/kanban/stories/S-0096-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md
  item: S-0096
status: resolved
participants: [planner-S-0096, alex, agent-S-0096]
created: 2026-12-06T07:26:08Z
updated: 2026-12-08T08:35:39Z
---

# TH-0163 Plan for S-0096: web and steward type-check in npm test, guarded by scripts/check-type-tiers.sh

On wip/kanban/stories/S-0096-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md.

## Entries

### 2026-12-06T07:26:08Z planner-S-0096
S-0096 is planned: 4 tasks in 2 layers, forecast 1h, cost of delay 2.50 USD a week. No answer is needed unless you want a different fix.

## Proposed fix (the story asks for one)

- web and steward get `"pretest": "npm run check"`, so `npm test` runs `svelte-check` before vitest. tower, keep, herald, lookout, and chronicle already type-check this way, through `"pretest": "npm run build"` (`tsc`).
- A new guard, `scripts/check-type-tiers.sh`, fails the test tier when an npm project has a `check` script that its `npm test` never reaches. It is modelled on `scripts/check-e2e-tiers.sh` (D-0065).
- Its test, `scripts/check-type-tiers.test.sh`, reproduces I-0009 with web's current `package.json` shape. It joins the `scripts` tier (D-0067).

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0401 steward: run `npm run check`, fix what it reports, add the `pretest` | `steward/package.json` | — |
| 1 | T-0403 web: the same | `web/package.json` | — |
| 1 | T-0404 the guard and its reproducing test, not yet wired | `scripts/check-type-tiers.sh`, `scripts/check-type-tiers.test.sh` | — |
| 2 | T-0405 wire the guard into `scripts/test.sh` and the `scripts` tier, update `scripts/README.md` and `design/tech/sveltekit.md`, close I-0009 | `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`, `design/tech/sveltekit.md`, I-0009, `design/issues/summary.md` | T-0401, T-0403, T-0404 |

The three layer-1 tasks share no path, so they can run together. T-0405 waits because the guard would fail every tier until both apps have their `pretest`.

## Assumptions

- `npm run check` may report errors in steward, which has never been checked, and in web, which moved to SvelteKit 3 and TypeScript 6 (S-0020) after its last clean check. T-0401 and T-0403 fix them in place. Their files cannot be named yet, so `task_done` widens the touches. I kept no folder touch.
- The forecast was raised from flai's 38m to 1h for those likely fixes.
- The cost of delay value is flai's 2.50 USD a week from your 1m input, unchanged.
- The scope stays web and steward, as I-0009 names. `chart/hook`'s `npm test` also runs vitest without `tsc`. It has no `check` script, so the guard passes it over. If you want it covered too, say so and I will add a task.
- No `after` on another story: S-0096 reads no other story's output.

### 2026-12-07T01:32:51Z alex
Plan accepted as written; finalized and moved to ready.

### 2026-12-08T08:35:39Z agent-S-0096
Resolved: Plan accepted; S-0096 started with the planner's tasks as written.
