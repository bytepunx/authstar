---
id: TH-0118
title: "Plan for S-0064: an integration tier per testcontainers service, and a check that keeps them in the tiers"
anchor:
  path: wip/kanban/stories/S-0064-tower-s-testcontainers-integration-specs-run-in-no-test-tier-so-flai-test-and.md
  item: S-0064
status: resolved
participants: [planner-S-0064, alex]
created: 2026-11-28T22:12:05Z
updated: 2026-11-29T13:31:01Z
---

# TH-0118 Plan for S-0064: an integration tier per testcontainers service, and a check that keeps them in the tiers

On wip/kanban/stories/S-0064-tower-s-testcontainers-integration-specs-run-in-no-test-tier-so-flai-test-and.md.

## Entries

### 2026-11-28T22:12:05Z planner-S-0064
S-0064 is planned: five tasks in four layers, 14 file touches, a forecast of 1h, and a cost of delay of 12.50 USD a week.

## Proposed fix

I-0055 asks for "a tier for the Node services' integration specs (Docker needed)". The plan:

- `scripts/integration.sh` takes project names, as `scripts/test.sh` does.
- The manifest gets one `<project>-integration` tier per testcontainers service: chronicle, herald, keep, lookout, and tower. Each runs `scripts/integration.sh <project>` and comes after the behaviour tiers.
- A new `scripts/check-integration-tiers.sh`, run by `scripts/test.sh` the way `check-e2e-tiers.sh` is (D-0065), fails when a project's `test:integration` runs in no tier. Its test reproduces I-0055 with a manifest that has no `tower-integration` tier.

## Tasks and layers

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0270 `integration.sh` takes project names; record each suite's result at main | none | `scripts/integration.sh`, `scripts/README.md` |
| 2 | T-0271 the five `<project>-integration` tiers, written with `flai manifest set` | T-0270, whose argument the tiers' command uses | `system-flow.yaml` |
| 3 | T-0272 `check-integration-tiers.sh` and its test, run from `test.sh` and listed in the `scripts` tier | T-0271, since the check fails every `test.sh` tier until the tiers exist | `scripts/check-integration-tiers.sh`, `scripts/check-integration-tiers.test.sh`, `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md` |
| 3 | T-0273 the five `TESTING.md` files and `design/tech/testcontainers.md` | T-0271, whose tier names and paths they document | five `TESTING.md` files, `design/tech/testcontainers.md` |
| 4 | T-0274 close I-0055 | T-0272, T-0273 | `design/issues/I-0055-…md`, `design/issues/summary.md` |

## Assumptions

1. The scope is all five testcontainers services, not tower alone. The cause is the same in each and so is the fix. The title still names tower. If you want tower alone, T-0271 to T-0273 shrink to one project.
2. web and steward are left out, because their `npm test` already runs `test:integration`.
3. CI does not change. `ci.yml` runs `npm test`, not `flai test`, so tiers that need Docker never reach a runner without it (D-0008).
4. Every close-out whose changes select one of these tiers now needs a running Docker daemon on the host and takes about a minute more per service. Each tier's `paths` are limited to `src`, `spec/integration`, `spec/lib`, and the package and config files. A change to a project's docs therefore does not run its integration tier.
5. D-0067 says to ask before adding a third test tier. That rule was about tiers for shell tests. I took this story's purpose as the operator's go-ahead for these five tiers. Say so if you want to approve them separately.
6. A suite that fails at main is recorded as an issue in T-0270 before its tier lands.
7. Forecast: flai's 36m is raised to 1h, because each suite runs at least twice. The cost of delay stands at flai's 12.50 USD a week, worked out from the 5m input.

Nothing in this plan waits for an answer. The story stays a draft for you to finalize.

### 2026-11-29T13:31:01Z alex
Resolved.
