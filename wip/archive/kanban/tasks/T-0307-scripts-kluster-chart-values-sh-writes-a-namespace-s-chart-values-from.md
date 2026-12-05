---
id: T-0307
type: task
nature: improvement
title: scripts/kluster-chart-values.sh writes a namespace's chart values from integration/values/kluster.yaml and the harness's fresh secrets, with its test
status: done
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:47:50Z
updated: 2026-12-03T22:20:08Z
transitions:
  - to: ready
    at: 2026-12-03T22:14:26Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-03T22:14:26Z
    by: agent-S-0071
  - to: done
    at: 2026-12-03T22:20:08Z
    by: agent-S-0071
stream: S-0071
tags: [integration]
touches: [scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, scripts/kluster-signet-push.mjs, scripts/test.sh]
usage:
  source: log
  seconds: 342
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 302
      output: 16039
      cache_read: 5485813
      cache_write: 90118
      cost: 2.1021
---
# T-0307 scripts/kluster-chart-values.sh writes a namespace's chart values from integration/values/kluster.yaml and the harness's fresh secrets, with its test

## Work

Write `integration/values/kluster.yaml`, the chart values every kluster namespace shares: the trust domain `authstar.cluster.local`, the signet addresses, the database hosts and admin Secret, and each service's `config` from `integration/config/authstar/*`. Write `scripts/kluster-chart-values.sh <namespace>`, POSIX `sh` under `set -eu`, which writes, under `.flai-cache/kluster/state/<namespace>/`, the per-namespace values: `global.signet.namespace`, the image tag `$FLAI_KLUSTER_TAG`, the prefixed database names, the RabbitMQ vhost and user, and each service's `secrets` with the fresh keys and operator tokens `integration/scripts/lib-secrets.sh` makes today, so that the hook writes what `scripts/kluster-signet.sh` writes now. No secret goes into the repository. Write `scripts/kluster-chart-values.test.sh` for the default namespace and a story's, checking that `helm template chart` renders with the result. It waits for nothing in this story.

## Done when

- `flai test scripts/kluster-chart-values.sh` passes
- For `authstar` and `s-0071`, the rendered hook ConfigMap and Secret carry the same config and secret keys `scripts/kluster-signet.sh` pushes, compared in the test

## Notes
