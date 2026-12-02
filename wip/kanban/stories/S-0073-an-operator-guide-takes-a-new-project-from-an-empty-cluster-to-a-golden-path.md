---
id: S-0073
type: story
nature: feature
title: An operator guide takes a new project from an empty cluster to a golden-path login with authstar beside signet
status: ready
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:41:16Z
updated: 2026-12-02T19:09:38Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:38Z
    by: bytepunx
tags: [docs]
topics: [release, signet, kluster, helm, documentation]
touches: [docs/operators/install.md, docs/operators/index.md, docs/README.md, chart/README.md, README.md]
after: [S-0067, S-0068, S-0069, S-0070]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 43
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 20
          output: 143
          cache_read: 693384
          cache_write: 79666
          cost: 0.8221
cost_of_delay:
  value: 82.76
  by: planner-E-0007
  at: 2026-11-29T13:44:34Z
forecast:
  duration: 2h
  delivery: 2026-12-06T07:20:00Z
  basis: "Its own forecast of 2h; 8th in the pull order with an in-progress limit of 2, behind S-0065, S-0066, S-0067, S-0068, S-0069, S-0070, S-0071 and S-0072."
  by: flai
  at: 2026-12-02T19:02:51Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:09Z
---
# S-0073 An operator guide takes a new project from an empty cluster to a golden-path login with authstar beside signet

## Goal

An operator who has never installed authstar follows `docs/operators/install.md` from an empty cluster to a user signing in through portcullis to a registered application, installing everything from released, pinned artifacts. No install procedure exists today: `docs/operators/index.md` covers configuration only, and `chart/README.md` assumes signet, its tokens, and the databases are already there.

## Acceptance criteria
- [ ] The guide lists each prerequisite with the version or chart version it was proven with and a command that shows it is ready: SPIRE, signet at a pinned chart version from `oci://ghcr.io/bytepunx/charts/signet`, Postgres, RabbitMQ with the vhost and users the chart checks for (S-0070), ClickHouse, and an identity provider
- [ ] It walks signet's bootstrap for a project: unsealing, the admin token, the operator token the hook reads, the Secret holding it, and the signet namespace the project gets, linking signet's own documentation rather than copying it
- [ ] It gives the install order and the `helm install` of a pinned chart version from the OCI registry (S-0067), with a values file setting the globals S-0066 adds and the database Secret S-0068 reads, and says what the hook does (bundles, ADR-0103 grants, checks) and what its failures mean
- [ ] It registers a consuming application with portcullis as a tenant or an application, from the operator bootstrap (ADR-0021) and tenant provisioning (ADR-0067) as they stand, and ends with the login the golden path checks
- [ ] It names, as out of this repository's scope, moving kluster's `authstar` profile and `bytepunx/deploy`'s `apps/authstar-platform` onto the published chart, and the consumers that wait on it (spotter, broadkeep, marketeer, loci, xeno-emporia)
- [ ] `docs/operators/index.md`, `docs/README.md`, the repository's `README.md`, and `chart/README.md` link the guide, and `chart/README.md` no longer calls publishing a follow-up
- [ ] Every command in the guide was run against a kluster cluster, or the guide marks the ones that were not and why

## Tasks
- T-0317 docs/operators/install.md lists the prerequisites with proven versions and readiness checks, and walks signet's bootstrap for a project
- T-0318 The guide gives the install order and the helm install of a pinned chart from the registry, with its values file and what the hook's failures mean
- T-0319 The guide registers a consuming application with portcullis, ends at the golden-path login, and names the consumers' moves as out of scope
- T-0320 docs/operators/index.md, docs/README.md, README.md, and chart/README.md link the install guide

## Notes

- Restart robustness a consumer meets on day one is tracked apart (I-0046 by S-0049, I-0057, I-0061, I-0062); the guide may link the issues as known problems but fixes none.
- The guide follows `design/conventions/documentation.md`: an operator runbook for installation, with its settings indexed from `docs/operators/index.md`.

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
