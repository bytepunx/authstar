---
id: T-0491
type: task
nature: remediation
title: kluster-deploy.test.sh runs the deploy against a fake kubectl missing only ClickHouse, and against one with every service present
status: done
parent: S-0115
owner: bytepunx
created: 2026-12-16T02:37:01Z
updated: 2026-12-16T06:14:14Z
transitions:
  - to: ready
    at: 2026-12-16T06:11:45Z
    by: agent-S-0115
  - to: in-progress
    at: 2026-12-16T06:11:45Z
    by: agent-S-0115
  - to: done
    at: 2026-12-16T06:14:14Z
    by: agent-S-0115
stream: S-0115
tags: [kluster, testing]
touches: [scripts/kluster-deploy.test.sh]
after: [T-0490]
usage:
  source: log
  seconds: 149
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 4317
      cache_read: 1482953
      cache_write: 33078
      cost: 0.6377
---
# T-0491 kluster-deploy.test.sh runs the deploy against a fake kubectl missing only ClickHouse, and against one with every service present

## Work

Every case in `scripts/kluster-deploy.test.sh` is a dry run today, and a dry run's `kc` passes every read, so it cannot show a missing service. Add a case that runs the deploy for real against fakes first on `PATH`, as `scripts/kluster-teardown.test.sh` does: one fake script linked as `kubectl` and `helm` that logs each call to a file. Set `FLAI_KLUSTER_CONTEXT` and `KUBECONFIG` to scratch values. The fake `kubectl` answers `get --raw /readyz`, and passes every `get pod` and `get deployment` but `get pod <KLUSTER_CH_POD>` in `KLUSTER_CH_NAMESPACE`, where it prints a NotFound error to stderr and exits 1.

Cases:

- Missing only ClickHouse: the deploy exits non-zero; its output names ClickHouse, `clickhouse/clickhouse-shard0-0`, and the fake's error; the call log holds no `apply`, `create`, `delete`, or `helm` call.
- Every service present: the fake passes every read, and the deploy's output goes past the check step to the namespace step. Ending the run there is fine, for example by having the fake fail the first `apply` after the check, since the dry-run cases already cover the rest.

Run the new cases against main's copy of the script too (the test takes a script path) and check the ClickHouse case fails there: it reproduces the defect. Say so in the narrative.

Waits for T-0490, whose deploy behaviour it tests.

## Done when

- `sh scripts/kluster-deploy.test.sh` passes with both new cases and every existing one.
- The ClickHouse case fails against the main checkout's `scripts/kluster-deploy.sh`.
- The header lists the new cases and the tools they need.

## Notes
