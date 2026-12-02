---
id: T-0292
type: task
nature: feature
title: scripts/chart-package.sh stamps the newest release tags and the chart version, regenerates the manifest, and packages the chart
status: backlog
parent: S-0067
owner: bytepunx
created: 2026-11-29T13:46:09Z
updated: 2026-11-29T13:46:09Z
transitions: []
stream: S-0067
tags: [chart]
touches: [scripts/chart-package.sh, scripts/chart-package.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md, chart/Chart.yaml]
after: [T-0291]
---
# T-0292 scripts/chart-package.sh stamps the newest release tags and the chart version, regenerates the manifest, and packages the chart

## Work

Write `scripts/chart-package.sh <version> [<out-dir>]`, POSIX `sh` under `set -eu`, which copies `chart/` to a scratch directory, sets `version` and `appVersion` in the copy's `Chart.yaml`, stamps the copy's `defaults.imageTags` with the newest `<name>/vX.Y.Z` tag reachable from `HEAD` for each service and the hook (failing, naming the component, when one has none), regenerates the copy's `manifest.json` with `chart/tools/aggregate-manifest.mjs`, and runs `helm package`. Write `scripts/chart-package.test.sh` against a scratch git repository with tags, covering a full set of tags, a newer tag on a side branch it must not take, and a component with no tag; run it from the `scripts` tier (`scripts/test.sh`, the tier's `paths` with `flai manifest set`) and list it in `scripts/README.md`. Set `chart/Chart.yaml`'s committed `version` to say it is stamped at package time. It waits for the values layout and the defaults map it stamps.

## Done when

- `scripts/chart-package.test.sh` passes under `flai test scripts/chart-package.sh`
- `scripts/chart-package.sh 0.2.0` here produces `authstar-0.2.0.tgz` whose `helm template` names only released tags

## Notes
