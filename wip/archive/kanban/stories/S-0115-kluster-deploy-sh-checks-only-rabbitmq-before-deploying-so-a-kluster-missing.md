---
id: S-0115
type: story
nature: remediation
title: kluster-deploy.sh checks only RabbitMQ before deploying, so a kluster missing ClickHouse fails minutes later inside the chart's db-init hook
status: done
owner: alex
created: 2026-12-10T23:16:54Z
updated: 2026-12-16T07:50:39Z
transitions:
  - to: ready
    at: 2026-12-16T02:41:27Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-16T06:09:42Z
    by: agent-S-0115
  - to: review
    at: 2026-12-16T06:52:17Z
    by: agent-S-0115
  - to: done
    at: 2026-12-16T07:50:39Z
    by: bytepunx
tags: [kluster]
topics: [kluster, integration, testing]
touches: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-deploy.test.sh, scripts/README.md, integration/README.md, design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md, design/issues/summary.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2566
  priced_by: harness
  empty_wakes: 1
  turns:
    - day: 2026-12-16
      ceremony: 4
      empty_wakes: 1
      work: 39
  subagents:
    - type: fork
      runs: 2
      calls: 11
      cost: 0.8205
      last: 2026-12-16T06:12:14Z
  models:
    - model: claude-opus-5-5
      input: 126
      output: 29182
      cache_read: 10025454
      cache_write: 223624
      cost: 4.3111
  strategic:
    - kind: planner
      seconds: 327
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 86
          output: 28236
          cache_read: 5946283
          cache_write: 162245
          cost: 3.0523
    - kind: orchestrator
      seconds: 166
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 54
          output: 395
          cache_read: 1854486
          cache_write: 284754
          cost: 2.2979
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: orchestrator
    at: 2026-12-16T02:39:15Z
  value: 37.5
  by: planner-S-0115
  at: 2026-12-16T02:40:03Z
forecast:
  duration: 45m
  delivery: 2026-12-16T09:26:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, behind S-0105 and S-0107."
  by: flai
  at: 2026-12-16T05:57:47Z
finalized:
  by: orchestrator
  at: 2026-12-16T02:41:05Z
---
# S-0115 kluster-deploy.sh checks only RabbitMQ before deploying, so a kluster missing ClickHouse fails minutes later inside the chart's db-init hook

## Goal

`scripts/kluster-deploy.sh` checks for only one of the kluster's shared services before it deploys: RabbitMQ, through `kluster_need_pod`. It does that in `deploy_rabbitmq`, after it has already created the namespace, applied `admin-rbac.yaml`, and removed the objects the release does not own. The chart also depends on Postgres and ClickHouse (its `db-init` Job makes the prefixed databases in both) and on signet (the hook token is minted from `signet/signet-admin`). None of these is checked up front.

On 2026-12-10 a promotion of main into the default namespace (TH-0217) ran against a cluster whose `kluster up` had stopped before installing ClickHouse. The deploy got through RabbitMQ, the secrets, TLS, and the chart values. Then `helm upgrade --install` failed in the pre-install hook with `job authstar-authstar-db-init failed: BackoffLimitExceeded`, and only the Job's log said why: `curl: (6) Could not resolve host: clickhouse.clickhouse.svc.cluster.local`. Earlier the same day, the same deploy against a cluster with no shared services at all failed at the RabbitMQ check, but only after it had created the namespace.

Before it changes anything in the cluster, check every shared service the deploy needs and stop with one message that names all the missing ones. A half-made kluster should then fail in seconds, with the fix spelled out, instead of minutes later inside a Helm hook. The kluster-side defect, that `kluster up` can leave a cluster missing addons, is kluster's S-0009.

## Acceptance criteria
- [x] `kluster-deploy.sh` checks the RabbitMQ, Postgres, ClickHouse, and signet pods (from the `KLUSTER_*` namespace and pod variables, plus signet's) after `kluster_require` and before its namespace step. It creates, applies, or deletes nothing in the cluster before that check passes.
- [x] When one or more of these pods cannot be read, the deploy exits non-zero with one message that names each missing service with its namespace/pod and kubectl's own error, and says to bring the kluster up with its profile's shared services (or set the `KLUSTER_*` variables).
- [x] `scripts/kluster-deploy.test.sh` covers a cluster missing only ClickHouse: the deploy stops at the check, names ClickHouse, and runs no `apply`, `create`, `delete`, or `helm` command. It also covers a cluster with every service present, where the deploy goes past the check as today.
- [x] `kluster-teardown.sh`'s existing per-service checks and `deploy_rabbitmq` keep working. The RabbitMQ check is not run twice, or running it twice is harmless.
- [x] `scripts/README.md` (or the script's header) describes the up-front check.

## Tasks
- T-0489 lib-kluster.sh gains kluster_need_shared_services, which checks RabbitMQ, Postgres, ClickHouse, and signet and names every one missing in one message
- T-0490 kluster-deploy.sh runs the shared-services check after kluster_require and before it creates, applies, or deletes anything in the cluster
- T-0491 kluster-deploy.test.sh runs the deploy against a fake kubectl missing only ClickHouse, and against one with every service present
- T-0492 scripts/README.md and integration/README.md describe the deploy's up-front shared-services check

## Notes

Found while diagnosing authstar's failed promotion of main on 2026-12-09 and 2026-12-10 (TH-0217, `.flai-cache/kluster/logs/authstar/deploy.log`). Related: kluster S-0009 (`kluster up` leaves a cluster missing profile addons and `kluster status` reports it as running) and kluster S-0008 (a stale spire pin leaves the cluster half-made).

A possible shape, for the planner to weigh: a `kluster_need_shared_services` in `scripts/lib-kluster.sh` that gathers every `kluster_need_pod` failure instead of dying on the first. `kluster-teardown.sh` could use it too.

### Planning

Planned by planner-S-0115 on 2026-12-16.

Touches, each a file:

| Touch | From | Why |
|-------|------|-----|
| `scripts/kluster-deploy.sh` | declared | The check runs here, before `deploy_chart`'s namespace step (T-0490). |
| `scripts/lib-kluster.sh` | declared | `kluster_need_shared_services` lives beside `kluster_need_pod` (T-0489). |
| `scripts/kluster-deploy.test.sh` | declared | The fake-kubectl cases, ClickHouse missing and all present (T-0491). |
| `scripts/README.md` | declared | The deploy's, the library's, and the test's rows (T-0492). |
| `integration/README.md` | co-change, layout | 12 of the 48 commits that changed the declared files changed it too. Its section "How the kluster deploy installs the chart" lists the deploy's steps in order, and the check is a new step (T-0492). |

`kluster-teardown.sh` is left out. Criterion 4 asks only that its checks keep working, and its test runs in the `scripts` tier, which a change to `lib-kluster.sh` selects. Teardown uninstalls the release before it reads any shared service, so moving its checks up front would change what a half-made cluster lets it remove. `scripts/test.sh` and `system-flow.yaml` co-change often, but `scripts/test.sh` already runs `kluster-deploy.test.sh` and the `scripts` tier's paths already list every touched script, so neither changes.

No folder touch, and no `after`: the story reads nothing another open story writes.

Topic `testing` was added: T-0491 builds the deploy test's first fake-kubectl run.

Forecast: `flai forecast` gave 32m at size 10 (5 criteria, 5 touches). It is set at 45m because the deploy test runs every case as a dry run today, and a dry run's `kc` passes every read. T-0491 must add a real run against a fake `kubectl` and `helm` on `PATH`, copied from `kluster-teardown.test.sh`'s fakes. Delivery is flai's 08:38Z moved by the same 13 minutes.

Cost of delay: 37.50 USD a week, `flai cod`'s figure, unadjusted. It comes from `time_lost_per_cycle: 15m`, which the orchestrator set on 2026-12-16 as TH-0236 recommended, at 150 USD an hour and one cycle a week. That matches S-0107's 15m and 37.50, the nearest kluster remediation.
