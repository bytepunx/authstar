---
id: D-0120
title: "Every chart template that runs an authstar image renders image: through the authstar.image helper, so an empty tag takes the release tag stamped in imageTags"
kind: decision
sources: [S-0067, T-0291, S-0068]
topics: [chart, helm, release]
paths: [chart/templates/_helpers.tpl, chart/values.yaml, chart/templates/hook-job.yaml, chart/templates/keep/pricing-sync-cronjob.yaml, chart/templates/herald/retention-purge-cronjob.yaml]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: [S-0068]
---

# D-0120 Every chart template that runs an authstar image renders image: through the authstar.image helper, so an empty tag takes the release tag stamped in imageTags

S-0067 made each service's and the hook's `image.tag` in `chart/values.yaml` empty by default. The `authstar.image` helper in `chart/templates/_helpers.tpl`, called as `{{ include "authstar.image" (list $ "<name>") }}`, renders `repository:tag` from the component's own `image.tag` when set, else from `imageTags.<name>`, which `scripts/chart-package.sh` stamps with the newest `<name>/vX.Y.Z` release tag. It fails the render, naming the component, when both are empty.

So a template that writes `image:` by hand from `.Values.<name>.image` renders an empty tag. S-0067's narrative records why T-0291's touches widened: "the eight service deployment templates and hook-job.yaml: they render `image:` and must call the new image helper." A new workload that runs an authstar image, such as a Job or CronJob on keep's or herald's image, calls the helper too.

S-0068 did so for the first two such workloads: keep's pricing sync and herald's retention purge CronJobs render `image: {{ include "authstar.image" (list $ "keep") | quote }}` and the same with `"herald"`. Its narrative records: "the CronJobs render image: through authstar.image (D-0120)."

Source: S-0067 (`wip/archive/agents/S-0067.md` § Decisions), T-0291; S-0068 (`wip/archive/agents/S-0068.md` § Decisions); `design/system/release.md` § Default image tags.
