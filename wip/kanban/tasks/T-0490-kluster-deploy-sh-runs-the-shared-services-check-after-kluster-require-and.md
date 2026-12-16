---
id: T-0490
type: task
nature: remediation
title: kluster-deploy.sh runs the shared-services check after kluster_require and before it creates, applies, or deletes anything in the cluster
status: backlog
parent: S-0115
owner: bytepunx
created: 2026-12-16T02:36:51Z
updated: 2026-12-16T02:36:51Z
transitions: []
stream: S-0115
tags: [kluster]
touches: [scripts/kluster-deploy.sh]
after: [T-0489]
---
# T-0490 kluster-deploy.sh runs the shared-services check after kluster_require and before it creates, applies, or deletes anything in the cluster

## Work

In `scripts/kluster-deploy.sh`, call `kluster_need_shared_services` under its own `kluster_step` (for example `shared services: RabbitMQ, Postgres, ClickHouse, signet`) right after `kluster_require` and `kluster_need openssl` / `helm`, before `deploy_chart`'s namespace step. Nothing that creates, applies, or deletes in the cluster may run before it: today the Namespace, `admin-rbac.yaml`, and the deletion of unowned objects all come before `deploy_rabbitmq`'s RabbitMQ check.

Keep `deploy_rabbitmq`'s `kluster_need_pod` or remove it; either is fine, since a second read is harmless. Say which in the narrative. Add the check to the steps the header lists, after the harness URL check.

Waits for T-0489, which writes `kluster_need_shared_services`.

## Done when

- On a cluster missing any of the four services, the deploy exits non-zero at the new step, with `kluster_die`'s one message, and runs no `apply`, `create`, `delete`, or `helm` command.
- With every service present, and under `KLUSTER_DRY_RUN=1`, the deploy goes past the check as before, and `sh scripts/kluster-deploy.test.sh` still passes.
- The header names the check and where it runs.

## Notes
