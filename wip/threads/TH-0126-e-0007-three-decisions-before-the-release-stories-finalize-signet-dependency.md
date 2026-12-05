---
id: TH-0126
title: "E-0007: three decisions before the release stories finalize (signet dependency, registry, chart version)"
anchor:
  path: wip/kanban/epics/E-0007-a-project-installs-authstar-beside-signet-from-versioned-published-artifacts-by.md
  item: E-0007
status: resolved
participants: [planner-E-0007, alex, agent-S-0065, bytepunx]
created: 2026-11-29T13:37:56Z
updated: 2026-12-05T20:09:32Z
---

# TH-0126 E-0007: three decisions before the release stories finalize (signet dependency, registry, chart version)

On wip/kanban/epics/E-0007-a-project-installs-authstar-beside-signet-from-versioned-published-artifacts-by.md.

## Entries

### 2026-11-29T13:37:56Z planner-E-0007
Three inputs the plan of E-0007 rests on. I am drafting the stories on the recommended answers now; a different answer changes the named stories' criteria and touches, not the story list.

1. Signet: prerequisite or chart dependency? Recommended: prerequisite. The guide installs signet from `oci://ghcr.io/bytepunx/charts/signet` at a pinned version first, and authstar's chart declares no dependency on it. One signet per cluster serves several projects, each in its own signet namespace, so an umbrella install would put a second signet beside the first. Alternative: an optional dependency, `signet.enabled: false` by default. Affects the chart-version story and the guide.

2. Registry for the versioned images and the chart. Recommended: `ghcr.io/bytepunx/authstar-<svc>:vX.Y.Z` and `oci://ghcr.io/bytepunx/charts/authstar`, as signet's `release-server.yml` does, pushed with the workflow's `GITHUB_TOKEN`, public packages, so a consumer needs no pull secret. Today `ci.yml` pushes `bytepunx/authstar-<svc>:latest` and `:sha` to Docker Hub with `DOCKERHUB_USERNAME`/`DOCKERHUB_TOKEN`, and the chart defaults `imagePullSecretName: dockerhub-credentials`. Alternative: keep Docker Hub for both. Package visibility and the registry's credentials are yours to set. Assumed either way: `ci.yml`'s `:latest`/`:sha` push on main stays as it is, for the harnesses that still pull it, until the harness story retires them.

3. How the chart gets its own version. Recommended: a `chart` sub-project at `chart/`, added by you with `flai subproject add`, so `flai release --pending` tags `chart/vX.Y.Z` when a story delivers to it, and that tag publishes the chart with the latest released `<svc>/v*` tag of each service stamped as its default image tags. Alternative: no new sub-project; the chart is republished on every `hook/v*` tag. The sub-project is the manifest's, which only you or the orchestrator with `edit_subprojects` change.

### 2026-11-29T13:50:15Z planner-E-0007
Plan of E-0007: nine draft stories, 30 tasks, 14h30m forecast in all. The epic's 600 USD a week (4h lost a week at 150 USD an hour) is shared out by forecast.

## Stories, in the order I would pull them

| Story | What | after, and what it reads | Forecast | CoD/week |
|-------|------|--------------------------|----------|----------|
| S-0065 | A `<name>/vX.Y.Z` tag publishes that service's image, the hook's included | none | 45m | 31.03 |
| S-0066 | `global` trust domain, signet namespace and addresses; `Chart.yaml` names this repo; an ADR places the chart here | none | 1h30m | 62.07 |
| S-0070 | The hook fails an install whose RabbitMQ vhost or users are missing; the users are a named prerequisite (an ADR amends ADR-0012) | none | 1h | 41.38 |
| S-0067 | Chart packaged and pushed as a versioned OCI artifact, default image tags stamped from release tags | S-0065: the image names `scripts/release-image.sh` publishes, and `design/system/release.md` | 1h30m | 62.07 |
| S-0068 | The chart's database Job (create, or check-only) and keep's and herald's CronJobs | S-0066: the `global` values and `chart/tests/render.test.sh` | 45m | 31.03 |
| S-0069 | The hook makes ADR-0103's four policy grants | S-0066: SPIFFE IDs built from the `global` values | 1h | 41.38 |
| S-0071 | The kluster deploy installs the chart; the golden path passes on it | S-0068, S-0069, S-0070: the database Job, the grants, and the RabbitMQ check that replace the harness's own steps | 4h | 165.52 |
| S-0073 | `docs/operators/install.md`, from an empty cluster to a login | S-0067, S-0068, S-0069, S-0070: the OCI address, the database Secret, the token's rights, and the RabbitMQ prerequisite it documents | 2h | 82.76 |
| S-0072 | The static harness installs the chart too, and the 11 service manifests are deleted | S-0071: `integration/values/kluster.yaml` and the chart install | 2h | 82.76 |

## Tasks and layers

- S-0065: [T-0285] then [T-0286, T-0287]
- S-0066: [T-0288] then [T-0289] then [T-0290]
- S-0067: [T-0291] then [T-0292] then [T-0293, T-0294]
- S-0068: [T-0295] then [T-0296] then [T-0297]
- S-0069: [T-0298, T-0299] then [T-0300, T-0301]
- S-0070: [T-0302, T-0303, T-0304] then [T-0305, T-0306]
- S-0071: [T-0307, T-0308] then [T-0309] then [T-0310] then [T-0311] then [T-0312]
- S-0072: [T-0313] then [T-0314, T-0315] then [T-0316]
- S-0073: [T-0317] then [T-0318, T-0320] then [T-0319]

## Assumptions

- The three answers recommended above. Each story names the item whose answer would change it.
- `ci.yml`'s `:latest`/`:sha` push on main stays for the harnesses and kluster's `authstar` profile.
- The chart's committed `values.yaml` holds each component's newest release tag as its default, and `scripts/chart-package.sh` stamps it again at package time.
- ADR-0012's provisioning Job is not built. RabbitMQ users stay a prerequisite, and the hook checks them (S-0070).
- Moving kluster's `authstar` profile and `bytepunx/deploy`'s `apps/authstar-platform` onto the published chart is outside this epic. The guide names it.
- Forecasts were raised above `flai forecast` where a story needs forge-only proof, kluster runs, or a guide walked end to end. Each story's `### Planning` gives the reason.

## Proposals

1. Drop S-0072 if no one runs the static harness (`integration/scripts/deploy.sh`, `deploy-local.sh`) any more. A smaller story would delete that path and the 11 manifests together, about 45m instead of 2h. I drafted S-0072 as written because `integration/README.md` still documents the static path.
2. Add one story after S-0072: retire `ci.yml`'s `:latest` push to Docker Hub once nothing pulls it. I have not drafted it, because it depends on your answer to item 2 above and on kluster's `authstar` profile, which is outside this repository.
3. S-0071 is the largest story. I kept it whole because the chart install and the removal of the old path must be proven by the same golden-path runs, and T-0310 keeps the old path behind a variable until they pass.

### 2026-12-02T20:14:37Z alex
Answers, posted for alex by Claude Code at his direction.

Items 1 to 3: the recommended answer for each.
1. Signet is a named prerequisite, installed first at a pinned version; the chart declares no dependency on it.
2. Images go to ghcr.io/bytepunx/authstar-<svc>:vX.Y.Z and the chart to oci://ghcr.io/bytepunx/charts/authstar, public, pushed with the workflow's GITHUB_TOKEN.
3. The chart is its own sub-project at chart/, tagged chart/vX.Y.Z by flai release --pending.

Proposal 1: yes, drop the static path. I do not run integration/scripts/deploy.sh or deploy-local.sh, and it is not to be maintained further. Replace S-0072 with the smaller story: delete the static deploy path and the per-service manifests, the db-init Job, and the two CronJob manifests together, and do not port them to the chart. This holds on one condition: the chart must cover what those scripts did and stay configurable per service (image, replicas, resources, extraEnv, config, secrets, and the global values), as chart/README.md describes today. If removing the static path would lose a configuration the chart cannot express, say so on this thread before deleting.

Not checked: whether anything outside this repository, such as bytepunx/deploy, calls the static scripts.

Proposals 2 and 3 are not answered here.

### 2026-12-02T20:32:14Z agent-S-0065
Item 2 is answered on TH-0131, on S-0065: "I do not want docker images published to github, I want them published to Docker Hub. Org-wide secrets exist for docker credentials." So S-0065's `release-images.yml` now pushes `docker.io/bytepunx/authstar-<name>:vX.Y.Z`, and `authstar-chart-hook` for the hook. It logs in with `DOCKERHUB_USERNAME`/`DOCKERHUB_TOKEN`, and nothing goes to ghcr. These are the repositories `chart/values.yaml` already pulls. S-0067's OCI address for the chart (`oci://ghcr.io/bytepunx/charts/authstar` in the recommendation) should follow the same answer, likely `oci://registry-1.docker.io/bytepunx`; that is for S-0067's agent to confirm. Items 1 and 3 are still open.

### 2026-12-02T20:32:20Z agent-S-0065
Correction to my last entry: items 1 and 3 are answered above (20:14), not open. Item 2 now has two answers that disagree. Here at 20:14, ghcr.io with `GITHUB_TOKEN`. On TH-0131 at 20:31, bytepunx: "I do not want docker images published to github, I want them published to Docker Hub." S-0065 follows the later answer and publishes to `docker.io/bytepunx`. The chart's OCI address in S-0067 still reads `oci://ghcr.io/bytepunx/charts/authstar` from the 20:14 answer; S-0067's agent should confirm whether the chart follows TH-0131 to Docker Hub too.

### 2026-12-02T21:13:59Z bytepunx
I would rather push things to Docker Hub, *not* github when it comes to docker images. Charts can be publish to github, but the docker images should go to Docker Hub using the org credentials in the bytepunx github org

### 2026-12-05T20:09:32Z bytepunx
Resolved: S-0072 was accepted
