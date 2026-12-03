---
id: S-0071
type: story
nature: improvement
title: The kluster deploy installs authstar from the chart, so the golden path proves the artifact a consumer installs
status: in-progress
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:40:45Z
updated: 2026-12-03T23:19:54Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:34Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-03T22:12:35Z
    by: agent-S-0071
blocked:
  - from: 2026-12-03T22:35:28Z
    until: 2026-12-03T23:12:59Z
    reason: awaiting the operator on TH-0136
tags: [integration]
topics: [release, kluster, signet, helm, integration]
touches: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, integration/README.md, scripts/README.md, system-flow.yaml, design/tech/helm.md, chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, scripts/test.sh, chart/README.md, chart/templates/herald/deployment.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-secret.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/tests/baseline.yaml, integration/scripts/chronicle-tls-front.mjs, design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md]
after: [S-0068, S-0069, S-0070]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1375
  priced_by: harness
  turns:
    - day: 2026-12-03
      ceremony: 3
      work: 62
  models:
    - model: claude-opus-5-5
      input: 324
      output: 142085
      cache_read: 32638736
      cache_write: 477549
      cost: 12.5377
  strategic:
    - kind: orchestrator
      seconds: 121
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 70
          output: 501
          cache_read: 1957405
          cache_write: 263960
          cost: 2.3602
cost_of_delay:
  value: 165.52
  by: planner-E-0007
  at: 2026-11-29T13:44:09Z
forecast:
  duration: 4h
  delivery: 2026-12-04T23:01:00Z
  basis: "Its own forecast of 4h; 1st in the pull order with an in-progress limit of 2, with nothing ahead of it."
  by: flai
  at: 2026-12-03T22:12:29Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:04Z
---
# S-0071 The kluster deploy installs authstar from the chart, so the golden path proves the artifact a consumer installs

## Goal

`flai kluster deploy`, through `scripts/kluster-deploy.sh`, installs the eight services with `helm upgrade --install` of `chart/` and a harness values file, in place of `kubectl apply` of `integration/manifests/1[0-8]-*.yaml`, and the golden path passes against it, in the default namespace and in a story's. Today the harness proves `integration/manifests/`, which has drifted from the chart a consumer installs.

## Acceptance criteria
- [ ] `scripts/kluster-deploy.sh` installs the chart as a Helm release in the namespace it deploys, with `integration/values/kluster.yaml` and the values it makes for that namespace (trust domain, signet namespace, image tag `$FLAI_KLUSTER_TAG`, database and RabbitMQ names), and applies no file under `integration/manifests/` but the namespace, `admin-rbac.yaml`, and the harness-only `18-ws-echo.yaml`
- [ ] The chart's hook, not `scripts/kluster-signet.sh`, writes the services' config and secrets and ADR-0103's policy grants (S-0069), and its database Job (S-0068) makes the namespace's prefixed databases; the harness keeps only what the chart names as a prerequisite, the RabbitMQ vhost and users (S-0070)
- [x] The kluster build builds and imports the hook image as it does the eight services', under the same tag
- [ ] `integration/scripts/scenario-golden-path.sh` passes against the default namespace and against a story's namespace after a fresh deploy and after a redeploy over running services, with the restarts I-0040 describes waited for as today
- [ ] `scripts/kluster-teardown.sh` uninstalls the release, and its test covers it
- [ ] Anything the harness needs that the chart lacks (such as chronicle's in-pod TLS front, `14-chronicle.yaml`) is added to the chart as a values option, or kept in the harness's values with the reason written in `integration/README.md`
- [ ] `integration/README.md`, `scripts/README.md`, and `design/tech/helm.md` say the harness installs the chart, and how

## Tasks
- T-0307 scripts/kluster-chart-values.sh writes a namespace's chart values from integration/values/kluster.yaml and the harness's fresh secrets, with its test
- T-0308 The kluster build builds and imports the chart's hook image under the same tag as the eight services
- T-0309 The chart gains, as values options, what the harness manifests run that the chart lacks, such as chronicle's in-pod TLS front
- T-0310 scripts/kluster-deploy.sh installs the chart with helm upgrade --install, and the golden path passes in the default and a story's namespace, fresh and redeployed
- T-0311 scripts/kluster-teardown.sh uninstalls the namespace's Helm release before it removes the namespace, with its test
- T-0312 The kluster deploy's manifest path is removed, and integration/README.md, scripts/README.md, and design/tech/helm.md say the harness installs the chart

## Notes

- The static harness (`integration/scripts/deploy.sh`, `deploy-local.sh`, `provision.sh`) and the retirement of `integration/manifests/` follow in their own story, which reads this one's values file.
- `flai kluster deploy` runs this script for every story in review; a broken deploy holds every review. Keep the old path runnable behind a variable until the golden path passes on the chart, and remove it in the last task.

### Planning

`after`, each for output this story installs and builds on:

- S-0068: the database Job that makes the namespace's databases, in place of `kluster-deploy.sh`'s `pg_exec`/`ch_exec` steps.
- S-0069: the hook's ADR-0103 grants, in place of `kluster-signet.sh`'s `signet policy create`.
- S-0070: the hook's RabbitMQ check, which names the vhost and users the harness must still make.

S-0066 is not named: the harness sets its `global` values (trust domain, signet namespace and addresses), but S-0068 and S-0069 wait on it already, so it is on main before this story starts.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `scripts/kluster-deploy.sh`, `scripts/lib-kluster.sh` | design (criterion 1) | The deploy and its helpers (`kluster_render` rewrites manifest images today) |
| `scripts/kluster-signet.sh`, `scripts/kluster-signet-push.mjs`, `integration/scripts/lib-secrets.sh` | design (criterion 2), co-change | Bundles and grants move to the hook; what stays makes the hook's operator token and the values' secrets. `flai touches suggest` gives `lib-secrets.sh` 14% |
| `scripts/kluster-chart-values.sh`, `scripts/kluster-chart-values.test.sh` | layout | Builds a namespace's values file, with its test |
| `integration/values/kluster.yaml` | design (criterion 1) | The harness's values |
| `scripts/kluster-build.sh`, `scripts/test-kluster-build.sh`, `system-flow.yaml` | design (criterion 3) | The hook image build, a `kluster.components` entry, and the test tiers' paths |
| `scripts/kluster-teardown.sh`, `scripts/kluster-teardown.test.sh` | design (criterion 5) | `helm uninstall` |
| `chart/values.yaml`, `chart/templates/_helpers.tpl`, `chart/templates/chronicle/deployment.yaml` | design (criterion 6) | Chronicle's TLS front and any other harness need the chart lacks |
| `integration/README.md`, `scripts/README.md`, `design/tech/helm.md` | design (criterion 7) | Say how the harness deploys |

`flai touches suggest` also lists `integration/scripts/scenario-golden-path.sh` (12%), `provision.sh`, and the `integration/config/authstar/*` files. The golden path should pass unchanged, so it is not predicted; `provision.sh` is S-0072's; the config files feed the values as they are. The story's agent widens the touches if the golden path needs a change. No folder touch.

Forecast: `flai forecast` gave 49m (111 s per unit of size over 6 done improvement stories, size 26). Raised to 4h: the kluster deploy alone has a 30m timeout, and criterion 4 runs the golden path four times (two namespaces, fresh and redeploy), with the I-0040 restarts waited for; the deploy is shared by every story in review, so each round must be careful. Delivery 2026-11-30T22:54:00Z is flai's, moved by the 3h11m added.

Cost of delay: `flai cod` gives 165.52 USD a week, this story's share (4h of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands: the outcome's "golden path proves the artifact" rests on it.
