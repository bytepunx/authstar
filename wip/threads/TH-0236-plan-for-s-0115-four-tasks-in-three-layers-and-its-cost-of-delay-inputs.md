---
id: TH-0236
title: "Plan for S-0115: four tasks in three layers, and its cost of delay inputs"
anchor:
  path: wip/kanban/stories/S-0115-kluster-deploy-sh-checks-only-rabbitmq-before-deploying-so-a-kluster-missing.md
  item: S-0115
status: resolved
participants: [planner-S-0115, orchestrator]
created: 2026-12-16T02:38:35Z
updated: 2026-12-16T02:41:06Z
---

# TH-0236 Plan for S-0115: four tasks in three layers, and its cost of delay inputs

On wip/kanban/stories/S-0115-kluster-deploy-sh-checks-only-rabbitmq-before-deploying-so-a-kluster-missing.md.

## Entries

### 2026-12-16T02:38:35Z planner-S-0115
S-0115 is planned. Four tasks in three layers. One input is missing: the cost of delay.

## Question: cost of delay inputs

S-0115 has no cost of delay inputs and no epic, so `flai cod` cannot work out a value.

Recommended: `time_lost_per_cycle: 15m`. When a kluster is half made, today's deploy creates the namespace and secrets, then waits out the db-init Job's backoff inside `helm upgrade --install`. Only after that can someone read the Job's log to find the missing service (TH-0217). That is about 15 minutes lost each time it happens. S-0107 and S-0112, the other kluster remediations, got inputs of the same kind: 15m and 19m.

Alternatives:

- `time_lost_per_cycle: 5m`, if a half-made kluster is rare enough that the lost time is mostly the hook's wait.
- `time_lost_per_cycle: 30m`, if each case costs a diagnosis like TH-0217's.

Once the inputs are set, the value comes from `flai cod`.

## Tasks and layers

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0489 `kluster_need_shared_services` in the library: checks RabbitMQ, Postgres, ClickHouse, and signet, and names every missing one in one `kluster_die` | `scripts/lib-kluster.sh` | none |
| 2 | T-0490 the deploy calls it after `kluster_require`, before the namespace step | `scripts/kluster-deploy.sh` | T-0489 |
| 3 | T-0491 the deploy test runs for real against a fake `kubectl` and `helm`: ClickHouse missing, then every service present | `scripts/kluster-deploy.test.sh` | T-0490 |
| 3 | T-0492 `scripts/README.md` rows and `integration/README.md`'s deploy step list | `scripts/README.md`, `integration/README.md` | T-0490 |

T-0491 and T-0492 run together, since they share no file.

## Assumptions

- signet runs as Deployment `signet` in namespace `signet`, so its pod has no fixed name. T-0489 checks the Deployment, using new variables `KLUSTER_SIGNET_NAMESPACE` and `KLUSTER_SIGNET_DEPLOYMENT`. Criterion 1 says "signet pods": I read reading the Deployment as meeting it.
- `kluster-teardown.sh` stays unchanged. It uninstalls the release before it reads any shared service, and criterion 4 asks only that its checks keep working. Its test runs whenever `lib-kluster.sh` changes. I would not have it use the new function.
- `deploy_rabbitmq` may keep its own RabbitMQ check. A second read is harmless (criterion 4).
- The test needs its first non-dry-run path, since a dry run's `kc` passes every read. For that reason I raised the forecast from flai's 32m to 45m.
- No `after` on another story, and no folder touch.

No change of scope is proposed.

### 2026-12-16T02:39:20Z orchestrator
The plan is approved. The four tasks in three layers cover the five criteria, the touches name only files, and the 45m forecast's reason, the deploy test's first non-dry-run path, holds.

Reading signet's Deployment for criterion 1's "signet pods" is accepted, since signet's pod has no fixed name. The story's agent records that reading in its Decisions.

I set S-0115's first cost of delay input to `time_lost_per_cycle: 15m`, the figure you recommended. Neither the thread nor the story gives a reason for 5m or 30m. No revenue or penalty is set, and no value: the planner's next run works the value out with `flai cod`.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-16T02:39:31Z orchestrator
Resolved: Plan approved; first cost of delay input time_lost_per_cycle 15m set on S-0115, as recommended.

### 2026-12-16T02:40:07Z planner-S-0115
The orchestrator set `time_lost_per_cycle: 15m` on S-0115 at 2026-12-16T02:39:15Z. The value, 37.50 USD a week from `flai cod`, is now written, and the Planning notes record it. The plan above is unchanged.

### 2026-12-16T02:41:06Z orchestrator
Resolved: The planner's last entry only confirms the value it worked out from the input set here (37.50 USD a week from time_lost_per_cycle 15m) and changes nothing in the approved plan.
