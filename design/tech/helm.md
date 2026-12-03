---
title: Helm
updated: 2026-12-03
status: active
topics: [helm]
---

# Helm

Helm 3 renders, packages, and publishes the `authstar` chart in `chart/`, which deploys the eight services and runs the signet-provisioning hook ([ADR-0104](../adrs/0104-helm-chart-and-provisioning-hook.md), [ADR-0118](../adrs/0118-the-authstar-chart-lives-in-this-repository-under-chart-named-authstar-and.md)).

## Versions

| Where | Version |
|-------|---------|
| `chart/Chart.yaml` | `apiVersion: v2`, Helm 3 only |
| Host that runs the tests | v3.20.0 |
| `release-chart.yml` in CI | v3.20.0, pinned with `azure/setup-helm` |

## Where it is used

- `chart/`: the chart itself, installed with `helm install` or `helm upgrade`, from the checkout or from its published OCI artifact.
- `scripts/chart-package.sh`: runs `helm package` on a stamped copy of `chart/` ([release.md](../system/release.md#chart)).
- `.github/workflows/release-chart.yml`: on a `chart/vX.Y.Z` tag, runs the package script, `helm registry login` to Docker Hub, and `helm push` to `oci://registry-1.docker.io/bytepunx`.
- `scripts/chart-package.test.sh`: packages a scratch repository's chart and renders it with `helm template`. The `scripts` test tier runs it, so `flai test` and the close-out need `helm` on `PATH`.
- `chart/tests/render.test.sh`: runs `helm template` of the chart and compares the render with `chart/tests/baseline.yaml`. The `chart` test tier in `system-flow.yaml` runs it. The script exits 2, naming `helm`, when it is missing.
- `scripts/kluster-deploy.sh`: the kluster harness installs the chart into each namespace with `helm upgrade --install authstar chart --wait`, over `integration/values/kluster.yaml` and the namespace's values ([integration/README.md](../../integration/README.md)). So the golden path runs against the artifact a consumer installs.
- `scripts/kluster-teardown.sh`: runs `helm uninstall` of a story namespace's release before it removes what the deploy made outside the namespace.
- `scripts/kluster-chart-values.test.sh`: renders the chart with `helm template` over the kluster's values for a story namespace and the default one. The `scripts` test tier runs it.
- The kluster deploy and teardown need `helm` on `PATH` of the host flai runs them on; a dry run does not.
- `helm lint chart` checks the chart by hand.

## Why

- kluster installs its other addons as Helm charts, and a consumer can install a Helm chart with plain `helm install` or ArgoCD (ADR-0104).
- A Helm `pre-install,pre-upgrade` hook runs the signet provisioning before any service starts.
- An OCI registry holds a chart as it holds an image: it needs no separate chart repository index, and Docker Hub, where the images already go, serves both.

## Alternatives considered

- Plain manifests applied by hand or by script: no single versioned artifact describes an install (ADR-0104).
- Kustomize: it cannot run the provisioning hook before the services start, as a Helm hook does.
- A classic HTTP chart repository, such as an `index.yaml` on GitHub Pages: it needs the index regenerated and hosted on every release, and a second place to publish beside the image registry.
