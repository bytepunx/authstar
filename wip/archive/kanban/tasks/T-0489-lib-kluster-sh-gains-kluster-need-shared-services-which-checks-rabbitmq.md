---
id: T-0489
type: task
nature: remediation
title: lib-kluster.sh gains kluster_need_shared_services, which checks RabbitMQ, Postgres, ClickHouse, and signet and names every one missing in one message
status: done
parent: S-0115
owner: bytepunx
created: 2026-12-16T02:36:43Z
updated: 2026-12-16T06:10:43Z
transitions:
  - to: ready
    at: 2026-12-16T06:10:28Z
    by: agent-S-0115
  - to: in-progress
    at: 2026-12-16T06:10:28Z
    by: agent-S-0115
  - to: done
    at: 2026-12-16T06:10:43Z
    by: agent-S-0115
stream: S-0115
tags: [kluster]
touches: [scripts/lib-kluster.sh]
usage:
  source: log
  seconds: 15
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 874
      cache_read: 300139
      cache_write: 6695
      cost: 0.1291
---
# T-0489 lib-kluster.sh gains kluster_need_shared_services, which checks RabbitMQ, Postgres, ClickHouse, and signet and names every one missing in one message

## Work

Add `kluster_need_shared_services` to `scripts/lib-kluster.sh`, beside `kluster_need_pod`. It reads each shared service the deploy needs and gathers every failure instead of dying on the first:

- RabbitMQ: pod `$KLUSTER_RMQ_NAMESPACE/$KLUSTER_RMQ_POD`.
- Postgres: pod `$KLUSTER_PG_NAMESPACE/$KLUSTER_PG_POD`.
- ClickHouse: pod `$KLUSTER_CH_NAMESPACE/$KLUSTER_CH_POD`.
- signet: Deployment `signet` in namespace `signet`, which `signet_connect` port-forwards and whose `signet-admin` ServiceAccount mints the hook token. Its pod has no fixed name, so read the Deployment. Give it variables in the library's style, `KLUSTER_SIGNET_NAMESPACE` (default `signet`) and `KLUSTER_SIGNET_DEPLOYMENT` (default `signet`), and leave the existing `-n signet` uses as they are.

Each read goes through `kc`, so a dry run prints it and passes. Keep kubectl's own error for each, as `kluster_need_pod` does, so a missing pod, a missing namespace, and an unreachable cluster are told apart. When any read fails, call `kluster_die` once with one message that names each missing service with its namespace and pod (or Deployment) and kubectl's error, and says to bring the kluster up with its profile's shared services, or set the `KLUSTER_*` variables.

Leave `kluster_need_pod` as it is: `kluster-teardown.sh` and `deploy_rabbitmq` still call it. List the new variables and the function in the header's variable list.

Waits for no task.

## Done when

- `kluster_need_shared_services` exists, checks all four services, and fails once naming every missing one with its namespace, pod or Deployment, and kubectl's error.
- Under `KLUSTER_DRY_RUN=1` it prints the four reads and passes.
- `kluster_need_pod` is unchanged, and `sh scripts/kluster-teardown.test.sh` and `sh scripts/kluster-signet-forward.test.sh` pass.
- shellcheck, if the scripts tier runs it, passes on the file.

## Notes
