---
id: T-0289
type: task
nature: improvement
title: The trust domain, signet namespace, and signet addresses move to global values that every Deployment and the hook read, with a service override
status: done
parent: S-0066
owner: bytepunx
created: 2026-11-29T13:45:27Z
updated: 2026-12-02T19:13:36Z
transitions:
  - to: ready
    at: 2026-12-02T19:11:25Z
    by: agent-S-0066
  - to: in-progress
    at: 2026-12-02T19:11:25Z
    by: agent-S-0066
  - to: done
    at: 2026-12-02T19:13:36Z
    by: agent-S-0066
stream: S-0066
tags: [chart]
touches: [chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/templates/herald/deployment.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-job.yaml, chart/tests/render.test.sh, chart/templates/hook-secret.yaml]
after: [T-0288]
usage:
  source: log
  seconds: 131
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 32
      output: 10040
      cache_read: 2473738
      cache_write: 56746
      cost: 1.1091
---
# T-0289 The trust domain, signet namespace, and signet addresses move to global values that every Deployment and the hook read, with a service override

## Work

Add `global.trustDomain`, `global.signet.namespace`, `global.signet.addr`, and `global.signet.adminAddr` to `chart/values.yaml`, remove the repeated keys from the eight service subtrees, and add a helper in `_helpers.tpl` that gives a service's own value when set and the global one otherwise, failing with `required` and the key's name when both are empty. Point every Deployment and the hook's ConfigMap and Job at the helper. Extend `chart/tests/render.test.sh` to render with the old per-service values file and the new global one and show the same manifests (story criterion 2), to show an override winning, and to show the empty-key failures (criterion 3). It waits for the render test and its baseline, which prove the move changes nothing.

## Done when

- `flai test chart/values.yaml` passes with the extended test, and the render matches the baseline
- No service subtree in `chart/values.yaml` names `trustDomain`, `namespace`, `addr`, or `adminAddr` under `signet`

## Notes
