---
id: T-0313
type: task
nature: improvement
title: integration/scripts/deploy.sh and deploy-local.sh install the chart with integration/values/static.yaml
status: cancelled
parent: S-0072
owner: bytepunx
created: 2026-11-29T13:48:33Z
updated: 2026-12-02T20:30:33Z
transitions:
  - to: cancelled
    at: 2026-12-02T20:30:33Z
    by: alex
stream: S-0072
tags: [integration]
touches: [integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, integration/scripts/lib.sh, integration/values/static.yaml]
---
# T-0313 integration/scripts/deploy.sh and deploy-local.sh install the chart with integration/values/static.yaml

## Work

Write `integration/values/static.yaml` over `integration/values/kluster.yaml` (S-0071) for the static harness: namespace `authstar`, its signet namespace, `:latest` or locally built images as `deploy.sh` and `deploy-local.sh` use them, and the pull Secret `deploy.sh` makes. Make both scripts `helm upgrade --install authstar chart` with the two files and the secrets the harness generates, in place of `kubectl apply` of `manifests/01` and `manifests/1[0-7]`, keeping `00-namespace.yaml`, `admin-rbac.yaml`, and `18-ws-echo.yaml`. Move any shared helper into `integration/scripts/lib.sh`. It waits for nothing in this story; S-0071's values file is on main through the story's `after`.

## Done when

- `bash -n` passes on both scripts, and a dry run (`helm template` with the two files) renders the eight services
- Neither script applies a manifest the chart defines

## Notes
- 2026-12-02T20:30:33Z: moved to cancelled: S-0072 was rewritten to delete the static path, not port it to the chart (TH-0126, TH-0132)
