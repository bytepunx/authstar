---
id: T-0246
type: task
nature: feature
title: The kluster and local deploys apply 18-ws-echo.yaml and wait for the ws-echo rollout
status: backlog
parent: S-0058
owner: bytepunx
created: 2026-11-28T04:47:46Z
updated: 2026-11-28T04:47:46Z
transitions: []
stream: S-0058
tags: [integration, kluster]
touches: [scripts/kluster-deploy.sh, integration/scripts/deploy.sh, integration/scripts/deploy-local.sh]
---
# T-0246 The kluster and local deploys apply 18-ws-echo.yaml and wait for the ws-echo rollout

## Work

The three deploy scripts apply `manifests/1[0-7]-*.yaml` and wait for the rollouts of `KLUSTER_SERVICES` (`scripts/lib-kluster.sh`). Widen the glob to take `18-ws-echo.yaml`, and wait for `deployment/ws-echo` as well. Do not add `ws-echo` to `KLUSTER_SERVICES`, which also drives the image builds and signet bundles: `ws-echo` has neither. Fix the step text that counts "eight rollouts".

This task waits for none: it is the first layer. The manifest's name and deployment are fixed by this story's plan as `18-ws-echo.yaml` and `ws-echo`.

## Done when

- `scripts/kluster-deploy.sh` (in its dry run) and both `integration/scripts` deploys apply the new manifest and wait for `ws-echo`
- The `scripts` and `harness` tiers pass with `flai test` on the paths changed

## Notes
