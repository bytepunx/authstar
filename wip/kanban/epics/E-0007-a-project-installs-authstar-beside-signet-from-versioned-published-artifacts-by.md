---
id: E-0007
type: epic
nature: feature
title: A project installs authstar beside signet from versioned, published artifacts by one documented procedure
status: backlog
owner: alex
created: 2026-11-29T13:34:32Z
updated: 2026-11-29T13:34:32Z
transitions: []
tags: []
topics: [release, kluster, signet]
cost_of_delay:
  inputs:
    time_lost_per_cycle: 4h
    by: alex
    at: 2026-11-29T13:34:32Z
---
# E-0007 A project installs authstar beside signet from versioned, published artifacts by one documented procedure

## Outcome

A project that needs authstar and signet installs both from released artifacts, pinned by version, by following one operator guide, and gets a working golden-path login. Today authstar is deployed four ways that have drifted apart (`chart/`, `integration/manifests/`, kluster's `authstar` profile in Go, and `deploy/apps/authstar-platform` kustomize), every image is `:latest`, and nothing publishes the chart or its hook image.

The epic is done when:

- A component tag (`<name>/vX.Y.Z`, as `flai release --pending` makes) publishes that service's image under the same version, and the chart's hook image is built and published the same way.
- The chart is packaged and pushed as an OCI artifact with a version, and its default image tags are the released versions, not `:latest`.
- The chart is complete enough to be the one definition: database initialisation, the keep and herald CronJobs, the ADR-0103 signet policies, and RabbitMQ user provisioning are in it or are named prerequisites with a check that fails loud. Trust domain, namespace, and the signet addresses are set once as global values, not repeated in eight service blocks. `Chart.yaml` names this repository.
- The integration harness installs the chart rather than `integration/manifests/`, so the golden path proves the artifact a consumer installs.
- An operator guide under `docs/operators/` takes a new project from an empty cluster to a login: the prerequisites (SPIRE, signet at a pinned chart version, Postgres, RabbitMQ, ClickHouse, an identity provider), signet's bootstrap (unseal, admin token, the hook's operator token), the install order, and how a consuming application is registered with portcullis as a tenant or application.

## Stories

## Notes

- Survey of 2026-11-29 (operator's managing session): signet already releases this way. `release-server.yml` publishes `ghcr.io/bytepunx/signetd:vX.Y.Z` and `oci://ghcr.io/bytepunx/charts/signet` on a `server/v*` tag; follow its shape.
- Open decision for the planner to ask on a thread, with a recommendation: whether authstar's chart declares signet's chart as an optional dependency (an umbrella install), or the guide fixes an install order with signet as a prerequisite. One signet per cluster serves several projects, each in its own signet namespace, which argues for the prerequisite.
- Consumers that wait on this: spotter (E-0013, behind portcullis), broadkeep, marketeer (S-0031), loci and xeno-emporia through the `deploy` repository. Moving kluster's `authstar` profile and `deploy/apps/authstar-platform` onto the published chart is work in those repositories, outside this epic; name it in the guide.
- Restart robustness that a consumer would meet on day one is tracked apart: I-0046 (S-0049), I-0057, I-0061, I-0062.
- The time lost input is the operator's session's estimate: about four hours a week of hand deployment and drift across the consuming projects.
