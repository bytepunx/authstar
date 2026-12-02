---
id: ADR-0118
title: "The authstar chart lives in this repository under chart/, named authstar, and signet is a prerequisite it names but never installs or depends on"
status: accepted
date: 2026-12-02
supersedes: []
superseded_by: []
refines: [ADR-0104]
---

# ADR-0118 The authstar chart lives in this repository under chart/, named authstar, and signet is a prerequisite it names but never installs or depends on

## Context

[ADR-0104](0104-helm-chart-and-provisioning-hook.md) placed the Helm chart and its provisioning hook in a new repository, `bytepunx/authstar-chart`. That repository was never the chart's home. The chart was built in this repository under `chart/`, beside the hook sub-project (`chart/hook`) and the services whose images it deploys. Its `Chart.yaml` still named the chart `authstar-chart` and gave `bytepunx/authstar-chart` as its home and source.

Epic E-0007 versions and publishes the chart from this repository. ADR-0104 also left open how signet relates to the chart beyond "the chart does not install or manage signet itself". Each of the eight service subtrees in `chart/values.yaml` repeated signet's coordinates.

## Decision

The chart lives at `chart/` in `bytepunx/authstar`, is named `authstar`, and is versioned and published from here. This refines the part of ADR-0104 that created a new `authstar-chart` repository. Every other part of ADR-0104 stands: the hook, its operator bearer token, and the services' own SPIFFE-scoped access.

Signet is a named prerequisite of the chart:

- The chart declares no dependency on signet and never installs it.
- The operator installs signet first, from signet's own chart.
- The chart takes signet's coordinates once, under `global`: `trustDomain`, `signet.namespace`, `signet.addr`, and `signet.adminAddr`.
- A service may override any of them in its own `signet` subtree. The hook may override the admin address with `hook.signetAdminAddr`.
- A render with an empty `global.trustDomain` or `global.signet.addr`, and no override, fails and names the key.

One signet per cluster serves several projects, each in its own signet namespace. A dependency would install a second signet beside the first. This part is recorded on the recommendation of TH-0126 item 1 and TH-0129, which were not yet answered when it was written.

A release installed from the chart under its old name, `authstar-chart`, can be upgraded in place with `helm upgrade <release> chart/`:

- Helm keys a release by its release name, not its chart name.
- The eight services' resources carry only `app: <service>`, so the rename leaves them unchanged.
- Only the hook's ConfigMap, Secret, and Job carry `app.kubernetes.io/name`, which changes from `authstar-chart` to `authstar`.
- The ConfigMap and Secret are ordinary resources, updated in place.
- The Job is a `pre-install,pre-upgrade` hook with no delete policy, so Helm deletes the previous Job and creates a new one on each install and upgrade.
- No selector carries the label, so no immutable field changes.

## Consequences

- `chart/Chart.yaml` names the chart `authstar`, with `https://github.com/bytepunx/authstar` as its home and source.
- `chart/README.md` and `design/system/overview.md` point here, and no longer describe a separate chart repository.
- An install sets signet's coordinates once, under `global`, instead of eight times.
- The hook's image, the chart's published versions, and kluster's install from the chart follow in later stories of E-0007 (S-0065, S-0067, S-0071).

## Alternatives considered

- A separate `authstar-chart` repository, as ADR-0104 had it: it splits the chart from the services and the hook it is versioned with.
- Signet as an optional chart dependency, `signet.enabled: false` by default: it would install a second signet in a cluster where one already serves other projects.
