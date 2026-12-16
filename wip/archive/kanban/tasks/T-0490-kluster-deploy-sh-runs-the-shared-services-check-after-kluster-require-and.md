---
id: T-0490
type: task
nature: remediation
title: kluster-deploy.sh runs the shared-services check after kluster_require and before it creates, applies, or deletes anything in the cluster
status: done
parent: S-0115
owner: bytepunx
created: 2026-12-16T02:36:51Z
updated: 2026-12-16T06:11:06Z
transitions:
  - to: ready
    at: 2026-12-16T06:10:48Z
    by: agent-S-0115
  - to: in-progress
    at: 2026-12-16T06:10:49Z
    by: agent-S-0115
  - to: done
    at: 2026-12-16T06:11:06Z
    by: agent-S-0115
stream: S-0115
tags: [kluster]
touches: [scripts/kluster-deploy.sh]
after: [T-0489]
usage:
  source: log
  seconds: 17
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 453
      cache_read: 155582
      cache_write: 3470
      cost: 0.0669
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
