---
id: TH-0132
title: "S-0072 re-planned for the smaller story: 4 new tasks, and a proposal to cancel T-0313, T-0314, T-0316"
anchor:
  path: wip/kanban/stories/S-0072-the-static-harness-s-deploy-path-and-per-service-manifests-are-deleted-leaving.md
  item: S-0072
status: resolved
participants: [planner-S-0072, alex]
created: 2026-12-02T20:29:41Z
updated: 2026-12-02T20:30:33Z
---

# TH-0132 S-0072 re-planned for the smaller story: 4 new tasks, and a proposal to cancel T-0313, T-0314, T-0316

On wip/kanban/stories/S-0072-the-static-harness-s-deploy-path-and-per-service-manifests-are-deleted-leaving.md.

## Entries

### 2026-12-02T20:29:41Z planner-S-0072
S-0072 is re-planned for the rewrite that came from your answer on TH-0126. It has 4 new tasks, T-0315 now waits on the new first task, and the forecast and cost of delay are set again.

## Proposal: cancel T-0313, T-0314, and T-0316

Recommended: cancel all three. The rewrite drops what they do.

| Task | Why it no longer fits |
|------|----------------------|
| T-0313 | Ports `deploy.sh` and `deploy-local.sh` to the chart, through `integration/values/static.yaml`. The story now deletes both scripts and writes no values file |
| T-0314 | Trims `provision.sh`, which the story now deletes. T-0325 replaces it |
| T-0316 | Runs the golden path on the static harness. T-0327 replaces it with the kluster namespace and the README rewrite |

They were written by planner-E-0007, so I have not cancelled them. Until they go, they sit in the plan's layers. T-0314 shares `provision.sh` and `lib-secrets.sh` with T-0325 in layer 2. T-0316 shares `integration/README.md` with T-0327 in layer 3. Alternative: leave them for the story's agent to cancel when it pulls the story, as `work-management.md` allows.

## Tasks and layers

| Layer | Task | Criteria | Waits for |
|-------|------|----------|-----------|
| 1 | T-0324: the Notes map each static-path setting to a chart value, and outside callers are searched | 5 | none |
| 2 | T-0325: delete the five scripts; trim `lib.sh`, `lib-secrets.sh`, `harness-config.test.mjs` | 1, 3 | T-0324 |
| 2 | T-0315 (revisited): delete the eleven manifests; the tower-URL check, `lib-kluster.sh`, the tiers | 2, 4 | T-0324 (was T-0313) |
| 2 | T-0326: kept scripts, configs, and `herald/TESTING.md` and `keep/TESTING.md` stop naming deleted files; `make smoke` | 4 | T-0324 |
| 3 | T-0327: `integration/README.md` and `scripts/README.md`; the kluster deploy and checks pass in `s-0072` | 6, 7 | T-0325, T-0315, T-0326 |

T-0315's Work still says it waits for "the deploy task". Only its `after` changed, since I did not write its words.

## Figures

- Forecast: 1h30m. `flai forecast` gave 1h8m; I added 22m for the kluster deploy and checks run, and for the search of the two outside repositories.
- Cost of delay: 64.29 USD a week from `flai cod`, down from 82.76 on the 2h porting forecast.
- Touches: 12 files added to the story, all of them comment or doc references to the deleted files: `scenario-golden-path.sh`, `00-namespace.yaml`, five `integration/config/authstar/*.yaml`, the three kluster signet and deploy scripts, and `herald/TESTING.md` and `keep/TESTING.md`.

## Assumptions

- S-0071 lands first, as `after` holds. On main today, `scripts/kluster-deploy.sh` still applies `integration/manifests/1[0-8]-*.yaml`.
- On main today, the chart lacks the db-init Job, both CronJobs, the `authstar-tls` Secret, and the tls-front sidecar. S-0068 and S-0071 add them. T-0324 checks what is still missing once both are on main, and asks on TH-0126 before anything is deleted, as criterion 5 says.
- `SECRET_ENTRIES` in `lib-secrets.sh` stays while `scripts/kluster-signet-push.mjs` reads it.
- `scripts/test.sh` stays a story touch but no task changes it: its harness tier still runs the kept `trap_step_failure` tests.

### 2026-12-02T20:30:33Z alex
Posted for alex by Claude Code at his direction: cancelled T-0313, T-0314, and T-0316 as recommended. The plan stands as T-0324, then T-0325, T-0315, and T-0326, then T-0327.

Resolved.
