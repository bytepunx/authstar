---
id: T-0291
type: task
nature: feature
title: chart/values.yaml names the released image repositories with no latest tag, and an empty image tag renders the chart's stamped default
status: backlog
parent: S-0067
owner: bytepunx
created: 2026-11-29T13:45:54Z
updated: 2026-11-29T13:46:03Z
transitions: []
stream: S-0067
tags: [chart]
touches: [chart/values.yaml, chart/templates/_helpers.tpl, chart/tools/aggregate-manifest.mjs, chart/manifest.json, ".github/workflows/chart-manifest.yml"]
---
# T-0291 chart/values.yaml names the released image repositories with no latest tag, and an empty image tag renders the chart's stamped default

## Work

Set each service's and the hook's `image.repository` in `chart/values.yaml` to the name `scripts/release-image.sh` (S-0065) publishes, leave `image.tag` empty, and set `pullPolicy: IfNotPresent`. Add a helper in `_helpers.tpl` that renders a service's image as its repository and its tag, or, when the tag is empty, the chart's default for it: a `defaults.imageTags.<name>` map in `values.yaml` (or what fits better), committed with each component's newest `<name>/vX.Y.Z` tag at the time and stamped again by the package step. The helper fails with the service's name when neither is set. Point `chart/tools/aggregate-manifest.mjs` at the new repositories and tags, regenerate `chart/manifest.json` where the images can be read, and change `.github/workflows/chart-manifest.yml`'s registry login to match. It waits for nothing in this story: S-0065's mapping is on main through the story's `after`.

## Done when

- `helm template chart` renders each image with a released tag, none `:latest` and none `pullPolicy: Always`, and fails naming the service when a tag and its default are both empty
- `node chart/tools/aggregate-manifest.mjs --check` reads the new repositories, or this task's Notes say why it could not run here

## Notes
