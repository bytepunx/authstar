---
id: S-0115
type: story
nature: remediation
title: kluster-deploy.sh checks only RabbitMQ before deploying, so a kluster missing ClickHouse fails minutes later inside the chart's db-init hook
status: backlog
owner: alex
created: 2026-12-10T23:16:54Z
updated: 2026-12-10T23:16:54Z
transitions: []
tags: [kluster]
topics: [kluster, integration]
touches: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-deploy.test.sh, scripts/README.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0115 kluster-deploy.sh checks only RabbitMQ before deploying, so a kluster missing ClickHouse fails minutes later inside the chart's db-init hook

## Goal

`scripts/kluster-deploy.sh` checks for only one of the kluster's shared services before it deploys: RabbitMQ, through `kluster_need_pod`. It does that in `deploy_rabbitmq`, after it has already created the namespace, applied `admin-rbac.yaml`, and removed the objects the release does not own. The chart also depends on Postgres and ClickHouse (its `db-init` Job makes the prefixed databases in both) and on signet (the hook token is minted from `signet/signet-admin`). None of these is checked up front.

On 2026-12-10 a promotion of main into the default namespace (TH-0217) ran against a cluster whose `kluster up` had stopped before installing ClickHouse. The deploy got through RabbitMQ, the secrets, TLS, and the chart values. Then `helm upgrade --install` failed in the pre-install hook with `job authstar-authstar-db-init failed: BackoffLimitExceeded`, and only the Job's log said why: `curl: (6) Could not resolve host: clickhouse.clickhouse.svc.cluster.local`. Earlier the same day, the same deploy against a cluster with no shared services at all failed at the RabbitMQ check, but only after it had created the namespace.

Before it changes anything in the cluster, check every shared service the deploy needs and stop with one message that names all the missing ones. A half-made kluster should then fail in seconds, with the fix spelled out, instead of minutes later inside a Helm hook. The kluster-side defect, that `kluster up` can leave a cluster missing addons, is kluster's S-0009.

## Acceptance criteria
- [ ] `kluster-deploy.sh` checks the RabbitMQ, Postgres, ClickHouse, and signet pods (from the `KLUSTER_*` namespace and pod variables, plus signet's) after `kluster_require` and before its namespace step. It creates, applies, or deletes nothing in the cluster before that check passes.
- [ ] When one or more of these pods cannot be read, the deploy exits non-zero with one message that names each missing service with its namespace/pod and kubectl's own error, and says to bring the kluster up with its profile's shared services (or set the `KLUSTER_*` variables).
- [ ] `scripts/kluster-deploy.test.sh` covers a cluster missing only ClickHouse: the deploy stops at the check, names ClickHouse, and runs no `apply`, `create`, `delete`, or `helm` command. It also covers a cluster with every service present, where the deploy goes past the check as today.
- [ ] `kluster-teardown.sh`'s existing per-service checks and `deploy_rabbitmq` keep working. The RabbitMQ check is not run twice, or running it twice is harmless.
- [ ] `scripts/README.md` (or the script's header) describes the up-front check.

## Tasks

## Notes

Found while diagnosing authstar's failed promotion of main on 2026-12-09 and 2026-12-10 (TH-0217, `.flai-cache/kluster/logs/authstar/deploy.log`). Related: kluster S-0009 (`kluster up` leaves a cluster missing profile addons and `kluster status` reports it as running) and kluster S-0008 (a stale spire pin leaves the cluster half-made).

A possible shape, for the planner to weigh: a `kluster_need_shared_services` in `scripts/lib-kluster.sh` that gathers every `kluster_need_pod` failure instead of dying on the first. `kluster-teardown.sh` could use it too.
