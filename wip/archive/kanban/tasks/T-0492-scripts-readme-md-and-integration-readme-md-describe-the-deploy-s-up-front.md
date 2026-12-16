---
id: T-0492
type: task
nature: remediation
title: scripts/README.md and integration/README.md describe the deploy's up-front shared-services check
status: done
parent: S-0115
owner: bytepunx
created: 2026-12-16T02:37:09Z
updated: 2026-12-16T06:14:19Z
transitions:
  - to: ready
    at: 2026-12-16T06:11:45Z
    by: agent-S-0115
  - to: in-progress
    at: 2026-12-16T06:11:45Z
    by: agent-S-0115
  - to: done
    at: 2026-12-16T06:14:19Z
    by: agent-S-0115
stream: S-0115
tags: [kluster, docs]
touches: [scripts/README.md, integration/README.md]
after: [T-0490]
usage:
  source: log
  seconds: 154
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 14
      output: 3309
      cache_read: 1136928
      cache_write: 25360
      cost: 0.4889
---
# T-0492 scripts/README.md and integration/README.md describe the deploy's up-front shared-services check

## Work

Describe the check where the deploy and its helpers are documented:

- `scripts/README.md`: in the `kluster-deploy.sh` row, say that after the harness URL check, and before it changes anything in the cluster, it checks RabbitMQ, Postgres, ClickHouse, and signet and stops naming every one missing. In the `lib-kluster.sh` row, name `kluster_need_shared_services` beside `kluster_need_pod`. In the `kluster-deploy.test.sh` row, name the fake-kubectl cases T-0491 adds.
- `integration/README.md`, section "How the kluster deploy installs the chart": add the check to the numbered list of what the deploy does, after step 1, and renumber.

Waits for T-0490, whose order of steps it describes. It runs with T-0491; the `kluster-deploy.test.sh` row names T-0491's cases as its Work says them.

## Done when

- Both files describe the check, and its place before the namespace step.
- `scripts/lint-md.sh`, or `flai test` on the two files, passes.

## Notes
