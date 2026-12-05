---
id: S-0073
type: story
nature: feature
title: An operator guide takes a new project from an empty cluster to a golden-path login with authstar beside signet
status: done
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:41:16Z
updated: 2026-12-03T23:27:37Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:38Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-03T22:12:34Z
    by: agent-S-0073
  - to: review
    at: 2026-12-03T22:39:14Z
    by: agent-S-0073
  - to: in-progress
    at: 2026-12-03T22:58:05Z
    by: bytepunx
  - to: review
    at: 2026-12-03T23:00:26Z
    by: agent-S-0073
  - to: done
    at: 2026-12-03T23:27:37Z
    by: bytepunx
tags: [docs]
topics: [release, signet, kluster, helm, documentation]
touches: [docs/operators/install.md, docs/operators/index.md, docs/README.md, chart/README.md, README.md, design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md, design/issues/summary.md, design/issues/I-0071-the-chart-s-hook-replaces-each-service-s-whole-signet-config-and-bundle-on.md, design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md]
after: [S-0067, S-0068, S-0069, S-0070]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1751
  priced_by: harness
  turns:
    - day: 2026-12-03
      ceremony: 3
      test_runs: 1
      hand_edits: 2
      work: 84
  models:
    - model: claude-haiku-5-5
      input: 50
      output: 31580
      cache_read: 2834979
      cache_write: 185849
      cost: 0.2646
    - model: claude-opus-5-5
      input: 408
      output: 119456
      cache_read: 39871261
      cache_write: 436401
      cost: 13.3192
  strategic:
    - kind: orchestrator
      seconds: 67
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 39
          output: 292
          cache_read: 1146501
          cache_write: 160111
          cost: 1.3887
cost_of_delay:
  value: 82.76
  by: planner-E-0007
  at: 2026-11-29T13:44:34Z
forecast:
  duration: 2h
  delivery: 2026-12-04T11:42:00Z
  basis: "Its own forecast of 2h; 3rd in the pull order with an in-progress limit of 2, behind S-0071 and S-0072."
  by: flai
  at: 2026-12-03T22:12:29Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:09Z
---
# S-0073 An operator guide takes a new project from an empty cluster to a golden-path login with authstar beside signet

## Goal

An operator who has never installed authstar follows `docs/operators/install.md` from an empty cluster to a user signing in through portcullis to a registered application, installing everything from released, pinned artifacts. No install procedure exists today: `docs/operators/index.md` covers configuration only, and `chart/README.md` assumes signet, its tokens, and the databases are already there.

## Acceptance criteria
- [x] The guide lists each prerequisite with the version or chart version it was proven with and a command that shows it is ready: SPIRE, signet at a pinned chart version from `oci://ghcr.io/bytepunx/charts/signet`, Postgres, RabbitMQ with the vhost and users the chart checks for (S-0070), ClickHouse, and an identity provider
- [x] It walks signet's bootstrap for a project: unsealing, the admin token, the operator token the hook reads, the Secret holding it, and the signet namespace the project gets, linking signet's own documentation rather than copying it
- [x] It gives the install order and the `helm install` of a pinned chart version from the OCI registry (S-0067), with a values file setting the globals S-0066 adds and the database Secret S-0068 reads, and says what the hook does (bundles, ADR-0103 grants, checks) and what its failures mean
- [x] It registers a consuming application with portcullis as a tenant or an application, from the operator bootstrap (ADR-0021) and tenant provisioning (ADR-0067) as they stand, and ends with the login the golden path checks
- [x] It names, as out of this repository's scope, moving kluster's `authstar` profile and `bytepunx/deploy`'s `apps/authstar-platform` onto the published chart, and the consumers that wait on it (spotter, broadkeep, marketeer, loci, xeno-emporia)
- [x] `docs/operators/index.md`, `docs/README.md`, the repository's `README.md`, and `chart/README.md` link the guide, and `chart/README.md` no longer calls publishing a follow-up
- [x] Every command in the guide was run against a kluster cluster, or the guide marks the ones that were not and why

## Tasks
- T-0317 docs/operators/install.md lists the prerequisites with proven versions and readiness checks, and walks signet's bootstrap for a project
- T-0318 The guide gives the install order and the helm install of a pinned chart from the registry, with its values file and what the hook's failures mean
- T-0319 The guide registers a consuming application with portcullis, ends at the golden-path login, and names the consumers' moves as out of scope
- T-0320 docs/operators/index.md, docs/README.md, README.md, and chart/README.md link the install guide
- T-0330 The install guide's prerequisites name the proven chart and app versions of SPIRE, Dex, Postgres, RabbitMQ, and ClickHouse

## Notes

- Restart robustness a consumer meets on day one is tracked apart (I-0046 by S-0049, I-0057, I-0061, I-0062); the guide may link the issues as known problems but fixes none.
- The guide follows `design/conventions/documentation.md`: an operator runbook for installation, with its settings indexed from `docs/operators/index.md`.

### Criterion 1's versions

Sent back on TH-0138 for criterion 1, which lacked SPIRE's and Dex's versions. T-0330 took them from kluster's chart pin file (`~/.config/kluster/chart-versions.yaml`, written 2026-08-31, before the authstar-integration cluster was made) and each chart's `appVersion`: SPIRE chart 0.13.0 (1.7.2), Dex chart 0.24.1 (v2.44.0), and the Postgres, RabbitMQ, and ClickHouse charts beside them. RabbitMQ 4.1.3 and ClickHouse 25.7.5 match what the cluster reported, which ties the pins to this cluster; SPIRE's, Dex's, and Postgres's own versions were not read from the cluster, since the story's account cannot reach their namespaces.

### What the guide could not prove

- No published chart installs yet. Chart 0.1.0 is published, but three of its default images are missing on Docker Hub and the hook image needs credentials (I-0070); its hook cannot mount its ConfigMap on a first install (S-0071 fixes it); and it predates S-0068's Database Job. The guide says so and pins "the first version after 0.1.0".
- The real `helm install`, its hook, and the operator-token calls were not run by hand: the kluster account cannot mint signet's admin token, and `s-0073` holds the harness's install. The guide marks each such block; the tenant creation, application registration, sign-in, and account check are the golden path's steps 1, 4c, 2, and 3, which passed on `s-0073` at d74f2f9 (checks run 2026-12-03T22:34:54Z).

### Planning

`after`, each for output the guide documents:

- S-0067: the chart's OCI address and version scheme, the `helm install` the guide gives.
- S-0068: the database Job and the Secret it reads.
- S-0069: the grants the hook makes and the rights its token needs.
- S-0070: the RabbitMQ prerequisite and the hook's check.

S-0066 is not named, though the guide sets its `global` values: S-0068 and S-0069 wait on it already.

S-0071 is not named: the guide installs from the published chart, not the harness, though the harness's values file is a worked example the story's agent may link once it exists.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `docs/operators/install.md` | design (E-0007 outcome) | The guide |
| `docs/operators/index.md`, `docs/README.md`, `README.md` | design (criterion 6) | Link it |
| `chart/README.md` | design (criterion 6) | Link it; drop "publishing is follow-up" |

`flai touches suggest` lists `design/system/overview.md` (3 of 12) and broad template-migration co-changes; none is changed by a guide. No folder touch.

Forecast: `flai forecast` gave 31m (154 s per unit of size over 13 done feature stories, size 12). Raised to 2h: criterion 7 runs every command from an empty namespace, signet's project bootstrap included, against kluster, and the history's median comes from code stories, not a runbook walked end to end. Delivery 2026-12-01T05:54:00Z is flai's, moved by the 1h29m added.

Cost of delay: `flai cod` gives 82.76 USD a week, this story's share (2h of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands: the consumers named in the epic wait on this guide more than on any other story.
- 2026-12-03T22:58:05Z: moved to in-progress: Unchecked acceptance criteria
