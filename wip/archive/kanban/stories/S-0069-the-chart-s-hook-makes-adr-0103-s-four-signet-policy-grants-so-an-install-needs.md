---
id: S-0069
type: story
nature: feature
title: The chart's hook makes ADR-0103's four signet policy grants, so an install needs no hand-run signet policy create
status: done
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:39:54Z
updated: 2026-12-03T21:27:13Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:18Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-03T20:59:16Z
    by: agent-S-0069
  - to: review
    at: 2026-12-03T21:25:06Z
    by: agent-S-0069
  - to: done
    at: 2026-12-03T21:27:13Z
    by: bytepunx
tags: [hook]
topics: [release, signet, helm, node]
touches: [chart/hook/src/policies.ts, chart/hook/src/policies.test.ts, chart/hook/src/runner.ts, chart/hook/src/runner.test.ts, chart/hook/src/index.ts, chart/hook/src/config.ts, chart/hook/src/config.test.ts, chart/templates/hook-configmap.yaml, chart/values.yaml, chart/README.md, chart/hook/src/testing/fakeAdminClient.ts, chart/tests/baseline.yaml, chart/tests/render.test.sh, design/system/overview.md, design/issues/I-0068-keep-s-stripe-webhook-after-its-signet-coordinated-restart-still-hangs-past-s.md, design/issues/summary.md]
after: [S-0066]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1559
  priced_by: harness
  turns:
    - day: 2026-12-03
      ceremony: 5
      hand_edits: 1
      work: 70
  models:
    - model: claude-opus-5-5
      input: 238
      output: 55546
      cache_read: 19321016
      cache_write: 278566
      cost: 7.0271
  strategic:
    - kind: orchestrator
      seconds: 42
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 25
          output: 144
          cache_read: 728754
          cache_write: 108244
          cost: 0.8887
cost_of_delay:
  value: 41.38
  by: planner-E-0007
  at: 2026-11-29T13:43:36Z
forecast:
  duration: 1h
  delivery: 2026-12-04T00:35:00Z
  basis: "Its own forecast of 1h; 2nd in the pull order with an in-progress limit of 2, behind S-0068."
  by: flai
  at: 2026-12-03T20:59:05Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:01Z
---
# S-0069 The chart's hook makes ADR-0103's four signet policy grants, so an install needs no hand-run signet policy create

## Goal

Installing or upgrading the chart leaves signet holding the policy grants ADR-0103 needs: herald's SPIFFE ID with `put` on tower's, keep's, and portcullis's namespace and service, and tower's with `put` on portcullis's. Today `integration/scripts/provision.sh` and `scripts/kluster-signet.sh` create them with `signet policy create`, and the chart's hook makes only `PutServiceConfig` and `SyncBundle` calls, so a consumer's herald and tower fail their cross-service writes until someone grants them by hand.

## Acceptance criteria
- [x] The hook lists signet's policies and creates each of the four grants that is missing, before it provisions the bundles, with the SPIFFE IDs built from the global trust domain and the release namespace S-0066 adds, and the target pattern from the global signet namespace
- [x] A grant already present is left alone, so a second install or an upgrade creates nothing and fails on nothing; a grant the hook cannot create fails the Job, naming the grant and signet's error
- [x] The four grants are listed in one place in the hook's code, with ADR-0103 cited, and `chart/values.yaml` can turn the step off for an operator who manages policies apart (`hook.policies.create`)
- [x] `chart/hook/src/policies.test.ts` covers a fresh signet, one with some grants present, one with all, and a refused create, against a fake admin client, and the `hook` test tier runs it
- [x] `chart/README.md` says the hook makes the grants and what its signet token must be allowed to do for it

## Tasks
- T-0298 chart/hook/src/policies.ts reconciles ADR-0103's four signet policy grants against signet's list, with its tests
- T-0299 The hook's config carries the trust domain, release and signet namespaces, and the hook.policies.create switch from the chart's values
- T-0300 The hook runs the policy reconcile before it provisions any bundle, through an admin client built from its operator token
- T-0301 chart/README.md says the hook makes ADR-0103's grants, the switch that turns it off, and the rights its token needs
- T-0329 design/system/overview.md's chart row says the hook makes ADR-0103's signet policy grants

## Notes

- The hook already holds the operator token from `hook.adminTokenSecretRef`; `AdminService.CreatePolicy` and `ListPolicies` take the same token (ADR-0103 § Consequences). Check `@bytepunx/signet-client`'s admin client exposes both before building on it.
- The harness's own grants in `provision.sh` and `kluster-signet.sh` stay until the harness installs the chart.

### Planning

`after` S-0066: the grants' SPIFFE IDs and target pattern are built from the `global.trustDomain` and `global.signet.namespace` values S-0066 adds, which the hook's ConfigMap passes on.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `chart/hook/src/policies.ts`, `chart/hook/src/policies.test.ts` | layout (criteria 1 to 4) | The grants and their reconcile, beside `provision.ts`, with its test |
| `chart/hook/src/runner.ts`, `chart/hook/src/runner.test.ts` | layout | Runs the step before the bundles |
| `chart/hook/src/index.ts` | layout | Builds the admin client the step needs, as it builds the GitOps client |
| `chart/hook/src/config.ts`, `chart/hook/src/config.test.ts` | layout | Reads the trust domain, namespaces, and the switch |
| `chart/templates/hook-configmap.yaml`, `chart/values.yaml` | design (criterion 3) | Pass them to the hook; `hook.policies.create` |
| `chart/README.md` | design (criterion 5) | The token's required rights |

`flai touches suggest` lists only `chart/templates/chronicle/deployment.yaml` and an archived chart story, from 2 commits; neither changes. If `@bytepunx/signet-client` lacks the policy calls, `chart/hook/package.json` and its lock join the touches with a version bump, which the story's agent widens. No folder touch.

Forecast: `flai forecast` gave 39m (154 s per unit of size over 5 done feature stories, size 15). Raised to 1h: the admin client's policy calls are unproven in this repository and may need a client upgrade. Delivery 2026-11-30T01:50:00Z is flai's, moved by the 21m added.

Cost of delay: `flai cod` gives 41.38 USD a week, this story's share (1h of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands.
