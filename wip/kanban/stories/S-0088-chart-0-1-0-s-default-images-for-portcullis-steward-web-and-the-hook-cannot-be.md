---
id: S-0088
type: story
nature: remediation
title: Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install
status: ready
owner: bytepunx
created: 2026-12-05T20:09:35Z
updated: 2026-12-06T07:23:53Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:53Z
    by: bytepunx
tags: [chart, release]
topics: [release]
touches: [chart/tools/aggregate-manifest.mjs, scripts/aggregate-manifest.test.sh, scripts/test.sh, system-flow.yaml, chart/README.md, scripts/chart-package.sh, scripts/chart-package.test.sh, ".github/workflows/release-chart.yml", design/system/release.md, docs/operators/install.md, design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md, design/issues/summary.md]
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
    - kind: planner
      seconds: 41
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 34
          output: 11692
          cache_read: 1737004
          cache_write: 60645
          cost: 1.0665
    - kind: orchestrator
      seconds: 18
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 12
          output: 67
          cache_read: 480679
          cache_write: 62233
          cost: 0.5802
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-05T20:09:35Z
  value: 75
  by: planner-S-0088
  at: 2026-12-05T20:14:12Z
forecast:
  duration: 1h30m
  delivery: 2026-12-07T03:48:00Z
  basis: "Its own forecast of 1h30m; 9th in the pull order with an in-progress limit of 2, behind S-0076, S-0079, S-0081, S-0082, S-0083, S-0084, S-0085, S-0086 and S-0087."
  by: flai
  at: 2026-12-06T06:31:53Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:56Z
---
# S-0088 Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install

## Goal

This story remediates [I-0070](../../../design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md), "Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0070 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0070 is closed with `flai issue close I-0070 --reason` saying what fixed it

## Tasks
- T-0381 aggregate-manifest --require-images reads every default image, the hook's included, anonymously and before any skip
- T-0384 A chart release waits, bounded, for its default images instead of packaging while they build
- T-0385 Publish the portcullis, steward, and web images chart 0.1.0 names, and confirm all nine default images pull anonymously
- T-0386 release.md and the install guide say the chart release checks every default image anonymously and waits for it
- T-0387 Close I-0070 with the reason naming the guard fix and the published images

## Notes

Cost of delay inputs set by flai from I-0070. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T22:31:01Z, 1.9 days before this story; under one cycle counts as one).

### Planning

Proposed cause, from the `release-chart.yml` run for `chart/v0.1.0` (GitHub Actions run 47206835184, 2026-12-03T21:27:35Z) and `chart/tools/aggregate-manifest.mjs`:

- The guard `scripts/chart-package.sh` relies on never ran. `aggregate-manifest.mjs --require-images` skips a service whose `signet.namespace` is empty before it reads the image, and every service in `chart/values.yaml` has `signet: {}`. The run logged `values.<name> missing image/signet coordinates, skipping` for each service and published in 14 s.
- The hook's image is never checked: `SERVICE_ORDER` holds the eight services only.
- The check, had it run, reads with the workflow's Docker Hub login, so a private repository passes it. `bytepunx/authstar-chart-hook:v0.1.0` was pushed (run 47206839624) but answers 401 anonymously: its repository is private.
- The chart tag was pushed with the image tags and packaged while their images were still building.
- `portcullis/v0.4.0`, `steward/v0.1.2`, and `web/v0.1.0` predate `release-images.yml`, and their images were never dispatched, as `design/system/release.md` § Default image tags asks. No newer tag of these three exists, so the next chart release stamps them again.

Fix: the check reads every default image, the hook's included, anonymously, before any skip, and waits a bounded time for images still building; then the three images are published, the hook's repository is made public, and all nine default images are confirmed to pull anonymously.

Touches, each a file:

| Touch | From | Why |
| --- | --- | --- |
| `chart/tools/aggregate-manifest.mjs` | layout | the skip, the missing hook check, the credentialed read |
| `scripts/aggregate-manifest.test.sh` | layout | new test, reproduces the skip with a stubbed `crane` and `yq` |
| `scripts/test.sh` | layout | the `scripts` tier lists each test by name |
| `system-flow.yaml` | layout | the `scripts` tier's `paths` name each script and test |
| `chart/README.md` | layout | documents `--require-images` |
| `scripts/chart-package.sh` | design | `design/system/release.md` § Default image tags |
| `scripts/chart-package.test.sh` | co-change | changes with `scripts/chart-package.sh` |
| `.github/workflows/release-chart.yml` | design | the release that raced the image builds |
| `design/system/release.md` | design | § Default image tags states the guard |
| `docs/operators/install.md` | design | § Choose the chart version names I-0070 |
| `design/issues/I-0070-…md`, `design/issues/summary.md` | criterion 2 | `flai issue close` writes them |

`flai touches suggest S-0088` listed nothing: the story declared no touches. No folder touch is kept.

No `after`: the story reads nothing another open story writes. S-0077 and S-0078 also touch `chart/README.md` and `docs/operators/install.md`; a trial merge judges that.

Figures:

- Forecast: `flai forecast` gave 6m with no touches, then 31m with the twelve touches (129 s per unit of size over 15 done remediation stories, size 14). Set to 1h30m, delivery 2026-12-06T08:00:00Z: about 1h more for three image builds of up to 6 minutes each and a step that waits on the operator's Docker Hub change.
- Cost of delay: `flai cod` gave 75 USD a week, from the operator's input of 30m lost per 168h cycle at 150 USD an hour. Kept: the input is the operator's. Until a fixed chart version is published, no operator can install authstar from the published chart, so the issue's single occurrence may understate it.
