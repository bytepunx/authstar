---
id: S-0067
type: story
nature: feature
title: The chart is packaged and pushed as a versioned OCI artifact whose default image tags are the released versions
status: done
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:39:12Z
updated: 2026-12-03T20:41:14Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:13Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-02T21:12:43Z
    by: agent-S-0067
  - to: review
    at: 2026-12-02T21:28:47Z
    by: agent-S-0067
  - to: done
    at: 2026-12-03T20:41:14Z
    by: bytepunx
tags: [chart]
topics: [release, ci, helm]
touches: [".github/workflows/release-chart.yml", scripts/chart-package.sh, scripts/chart-package.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, chart/Chart.yaml, chart/values.yaml, chart/templates/_helpers.tpl, chart/README.md, chart/tools/aggregate-manifest.mjs, ".github/workflows/chart-manifest.yml", design/system/release.md, design/tech/helm.md, design/tech/README.md, chart/templates/chronicle/deployment.yaml, chart/templates/herald/deployment.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/templates/hook-job.yaml]
after: [S-0065]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 977
  priced_by: harness
  turns:
    - day: 2026-12-02
      ceremony: 3
      hand_edits: 2
      work: 37
  models:
    - model: claude-opus-5-5
      input: 196
      output: 62879
      cache_read: 14553857
      cache_write: 278246
      cost: 6.1569
  strategic:
    - kind: orchestrator
      seconds: 29
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 18
          output: 131
          cache_read: 596866
          cache_write: 70524
          cost: 0.7088
cost_of_delay:
  value: 62.07
  by: planner-E-0007
  at: 2026-11-29T13:43:07Z
forecast:
  duration: 1h30m
  delivery: 2026-12-03T01:51:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, with nothing ahead of it."
  by: flai
  at: 2026-12-02T21:12:38Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:53:55Z
---
# S-0067 The chart is packaged and pushed as a versioned OCI artifact whose default image tags are the released versions

## Goal

A consumer installs authstar with `helm install authstar oci://<registry>/charts/authstar --version X.Y.Z` and gets, by default, the released image of each service and of the hook, not `:latest`. Today nothing packages or pushes the chart (`chart/README.md` calls it follow-up), and every `image.tag` in `chart/values.yaml` is `latest` with `pullPolicy: Always`.

## Acceptance criteria
- [x] The chart's release tag, as TH-0126 answers it (recommended: `chart/vX.Y.Z` on a `chart` sub-project), runs `.github/workflows/release-chart.yml`, which packages `chart/` with that version as the chart's `version` and pushes it to `oci://<registry>/charts/authstar`, as signet's `release-server.yml` pushes `oci://ghcr.io/bytepunx/charts/signet`
- [x] `scripts/chart-package.sh <version>` stamps each service's and the hook's default `image.tag` with the newest `<name>/vX.Y.Z` tag reachable from the commit it packages, sets `appVersion`, regenerates `chart/manifest.json` from those images, and packages; its test, `scripts/chart-package.test.sh`, covers a component with no release tag, which fails the package naming the component
- [x] The committed `chart/values.yaml` holds no `latest` tag and no `pullPolicy: Always`; a service's `image.tag` left empty renders the chart's stamped default
- [x] The image repositories in `chart/values.yaml` and `chart/tools/aggregate-manifest.mjs` are the ones `scripts/release-image.sh` (S-0065) publishes, and `.github/workflows/chart-manifest.yml`'s login follows the registry
- [x] `helm pull` of a pushed version and `helm template` of it name only released image tags; the story shows it against a local OCI registry, since the real push needs the forge
- [x] `design/system/release.md` names the chart's artifact, version, and how its image tags are chosen, and `design/tech/helm.md` records Helm, its version, where it is used, and why

## Tasks
- T-0291 chart/values.yaml names the released image repositories with no latest tag, and an empty image tag renders the chart's stamped default
- T-0292 scripts/chart-package.sh stamps the newest release tags and the chart version, regenerates the manifest, and packages the chart
- T-0293 .github/workflows/release-chart.yml packages and pushes the chart on its release tag, proven against a local OCI registry
- T-0294 design/system/release.md names the chart's artifact and version rule, design/tech/helm.md records Helm, and chart/README.md installs from the registry

## Notes

- If TH-0126 settles on no `chart` sub-project, the trigger is the `hook/v*` tag instead, and the chart's version follows the hook's.
- Signet as a dependency or a prerequisite (TH-0126, item 1) decides whether `Chart.yaml` gains a `dependencies` entry; the recommendation is none.

### Planning

`after` S-0065: this story reads the image names and registry `scripts/release-image.sh` publishes, to stamp them as the chart's defaults (criterion 4), and extends the `design/system/release.md` S-0065 writes (criterion 6).

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `.github/workflows/release-chart.yml` | design (criterion 1) | The chart's tag-triggered package and push |
| `scripts/chart-package.sh`, `scripts/chart-package.test.sh` | layout (criterion 2) | Stamping and packaging in a script, with its test |
| `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md` | co-change, layout | The `scripts` tier runs and names the new test; `flai touches suggest` gives `scripts/test.sh` 26% |
| `chart/Chart.yaml`, `chart/values.yaml`, `chart/templates/_helpers.tpl` | design (criteria 1, 3) | Version, the empty-tag default, no `latest` |
| `chart/tools/aggregate-manifest.mjs`, `chart/manifest.json`, `.github/workflows/chart-manifest.yml` | layout (criterion 4) | The manifest is aggregated from the images `values.yaml` names, and its CI logs in to their registry |
| `chart/README.md` | layout | Its "publishing is follow-up" lines and install command |
| `design/system/release.md`, `design/tech/helm.md`, `design/tech/README.md` | design (criterion 6) | The release design, and Helm's tech record, which does not exist yet |

The rest of `flai touches suggest`'s list is broad co-change from template migrations; none was taken. No folder touch.

Forecast: `flai forecast` gave 57m (154 s per unit of size over 5 done feature stories, size 22). Raised to 1h30m: criterion 5 needs a local OCI registry in Docker and a push, pull, and render round, and stamping from git tags needs a test repository with tags. Delivery 2026-11-29T18:11:00Z is flai's, moved by the 33m added.

Cost of delay: `flai cod` gives 62.07 USD a week, this story's share (1h30m of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands: this is the story that makes a pinned install possible.

### Delivery

- The chart is pushed to Docker Hub, `oci://registry-1.docker.io/bytepunx/authstar`, not to `oci://ghcr.io/bytepunx/charts/authstar`. The operator's answer on TH-0131 (D-0118) sends authstar's artifacts to Docker Hub and nothing to GitHub. Docker Hub has no nested repositories, so the address has no `charts/` segment.
- The newest component tags predate `release-images.yml`, so their versioned images are not on Docker Hub (`docker manifest inspect docker.io/bytepunx/authstar-tower:v0.0.9` fails; `:latest` succeeds). Before the first `chart/vX.Y.Z` release, dispatch `release-images.yml` with `--ref <name>/vX.Y.Z` for each entry in `chart/values.yaml`'s `imageTags`. Until then the package step fails, naming the first missing image, and `chart-manifest.yml`'s `--check` fails on a change under `chart/`.
- Criteria 1 and 5 were proven against a local `registry:2` (T-0293's Notes). The real push needs the forge and the organisation's Docker Hub secrets.
- No kluster deploy was run: `scripts/kluster-deploy.sh` installs the static manifests, not the chart, until S-0071, so this story's change does not reach the namespace.
- S-0066 (in review) conflicts with this branch in `chart/README.md`, `design/tech/README.md`, and `design/tech/helm.md` (MS-0160). S-0067 resolves them at its sync if S-0066 is accepted first.
