---
id: E-0007
type: epic
nature: feature
title: A project installs authstar beside signet from versioned, published artifacts by one documented procedure
status: done
owner: alex
created: 2026-11-29T13:34:32Z
updated: 2026-12-05T20:09:32Z
transitions:
  - to: ready
    at: 2026-12-02T18:54:47Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-02T18:54:51Z
    by: agent-S-0065
  - to: review
    at: 2026-12-05T20:02:40Z
    by: agent-S-0072
  - to: done
    at: 2026-12-05T20:09:32Z
    by: bytepunx
tags: []
topics: [release, kluster, signet]
usage:
  source: sum
  seconds: 19853
  priced_by: harness
  turns:
    - day: 2026-12-02
      ceremony: 12
      test_runs: 4
      hand_edits: 8
      work: 248
    - day: 2026-12-03
      ceremony: 14
      test_runs: 2
      hand_edits: 5
      work: 369
    - day: 2026-12-04
      ceremony: 7
      hand_edits: 1
      work: 177
    - day: 2026-12-05
      ceremony: 5
      hand_edits: 1
      work: 84
  models:
    - model: claude-haiku-5-5
      input: 50
      output: 31580
      cache_read: 2834979
      cache_write: 185849
      cost: 0.2646
    - model: claude-opus-5-5
      input: 7331
      output: 829197
      cache_read: 276324988
      cache_write: 4401821
      cost: 104.0123
  strategic:
    - kind: planner
      seconds: 6461
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 56
          output: 57045
          cache_read: 1792380
          cache_write: 219418
          cost: 0.1827
        - model: claude-opus-5-5
          input: 228
          output: 106197
          cache_read: 20100542
          cache_write: 410853
          cost: 9.4318
    - kind: orchestrator
      seconds: 1005
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 641
          output: 4416
          cache_read: 18500562
          cache_write: 2633445
          cost: 22.4742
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
- S-0065 A component tag publishes that service's image under the same version, the chart's hook image included
- S-0066 The chart sets trust domain, namespace, and signet addresses once as global values, and Chart.yaml names this repository
- S-0067 The chart is packaged and pushed as a versioned OCI artifact whose default image tags are the released versions
- S-0068 The chart initialises or checks the services' databases and runs keep's pricing sync and herald's retention purge as CronJobs
- S-0069 The chart's hook makes ADR-0103's four signet policy grants, so an install needs no hand-run signet policy create
- S-0070 An install whose RabbitMQ vhost or service users are missing fails in the chart's hook, naming the service, before any service starts
- S-0071 The kluster deploy installs authstar from the chart, so the golden path proves the artifact a consumer installs
- S-0072 The static harness's deploy path and per-service manifests are deleted, leaving the chart and the kluster deploy as the one way to install authstar
- S-0073 An operator guide takes a new project from an empty cluster to a golden-path login with authstar beside signet

## Notes

- Survey of 2026-11-29 (operator's managing session): signet already releases this way. `release-server.yml` publishes `ghcr.io/bytepunx/signetd:vX.Y.Z` and `oci://ghcr.io/bytepunx/charts/signet` on a `server/v*` tag; follow its shape.
- Open decision for the planner to ask on a thread, with a recommendation: whether authstar's chart declares signet's chart as an optional dependency (an umbrella install), or the guide fixes an install order with signet as a prerequisite. One signet per cluster serves several projects, each in its own signet namespace, which argues for the prerequisite.
- Consumers that wait on this: spotter (E-0013, behind portcullis), broadkeep, marketeer (S-0031), loci and xeno-emporia through the `deploy` repository. Moving kluster's `authstar` profile and `deploy/apps/authstar-platform` onto the published chart is work in those repositories, outside this epic; name it in the guide.
- Restart robustness that a consumer would meet on day one is tracked apart: I-0046 (S-0049), I-0057, I-0061, I-0062.
- The time lost input is the operator's session's estimate: about four hours a week of hand deployment and drift across the consuming projects.
- 2026-12-02T18:54:47Z: moved to ready: follows S-0065, which moved to ready
- 2026-12-02T18:54:51Z: moved to in-progress: follows S-0065, which moved to in-progress
- 2026-12-05T20:02:40Z: moved to review: follows S-0072, which moved to review
- 2026-12-05T20:09:32Z: moved to done: follows S-0072, which moved to done
