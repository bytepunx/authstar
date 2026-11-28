---
id: T-0246
type: task
nature: feature
title: The kluster and local deploys apply 18-ws-echo.yaml and wait for the ws-echo rollout
status: done
parent: S-0058
owner: bytepunx
created: 2026-11-28T04:47:46Z
updated: 2026-11-28T22:15:28Z
transitions:
  - to: ready
    at: 2026-11-28T22:10:07Z
    by: agent-S-0058
  - to: in-progress
    at: 2026-11-28T22:10:07Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T22:15:28Z
    by: agent-S-0058
stream: S-0058
tags: [integration, kluster]
touches: [scripts/kluster-deploy.sh, integration/scripts/deploy.sh, integration/scripts/deploy-local.sh]
usage:
  source: log
  seconds: 321
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 27
      output: 184
      cache_read: 1855042
      cache_write: 28471
      cost: 0.7265
---
# T-0246 The kluster and local deploys apply 18-ws-echo.yaml and wait for the ws-echo rollout

## Work

The three deploy scripts apply `manifests/1[0-7]-*.yaml` and wait for the rollouts of `KLUSTER_SERVICES` (`scripts/lib-kluster.sh`). Widen the glob to take `18-ws-echo.yaml`, and wait for `deployment/ws-echo` as well. Before applying the manifests, make ConfigMap `ws-echo` in the namespace from `integration/scripts/ws-echo-upstream.mjs` (key `ws-echo-upstream.mjs`), idempotently (`kubectl create configmap ... --dry-run=client -o yaml | kubectl apply -f -`), so the script file is its one source; a redeploy that changes the script restarts `ws-echo` (`kubectl rollout restart` or a checksum annotation). Do not add `ws-echo` to `KLUSTER_SERVICES`, which also drives the image builds and signet bundles: `ws-echo` has neither. Fix the step text that counts "eight rollouts".

This task waits for none: it is the first layer. The names are fixed by this story's plan: manifest `18-ws-echo.yaml`, Deployment, Service, and ConfigMap `ws-echo`.

## Done when

- `scripts/kluster-deploy.sh` (in its dry run) and both `integration/scripts` deploys make the ConfigMap, apply the new manifest, and wait for `ws-echo`
- The `scripts` and `harness` tiers pass with `flai test` on the paths changed

## Notes
