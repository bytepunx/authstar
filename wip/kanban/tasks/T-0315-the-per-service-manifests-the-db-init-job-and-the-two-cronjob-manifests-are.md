---
id: T-0315
type: task
nature: improvement
title: The per-service manifests, the db-init Job, and the two CronJob manifests are deleted, and no script, check, or tier names them
status: backlog
parent: S-0072
owner: bytepunx
created: 2026-11-29T13:48:47Z
updated: 2026-11-29T13:48:47Z
transitions: []
stream: S-0072
tags: [integration]
touches: [integration/manifests/01-db-init-job.yaml, integration/manifests/10-tower.yaml, integration/manifests/11-keep.yaml, integration/manifests/11-keep-pricing-sync-cronjob.yaml, integration/manifests/12-herald.yaml, integration/manifests/12-herald-retention-purge-cronjob.yaml, integration/manifests/13-lookout.yaml, integration/manifests/14-chronicle.yaml, integration/manifests/15-steward.yaml, integration/manifests/16-web.yaml, integration/manifests/17-portcullis.yaml, scripts/lib-kluster.sh, scripts/check-harness-tower-urls.sh, scripts/check-harness-tower-urls.test.sh, scripts/README.md, system-flow.yaml]
after: [T-0313]
---
# T-0315 The per-service manifests, the db-init Job, and the two CronJob manifests are deleted, and no script, check, or tier names them

## Work

Delete the eleven manifests the chart now defines. Move `scripts/check-harness-tower-urls.sh` and its test to read the tower URLs from the values files, or remove both if the chart's render test covers what they check, and say which in this task's Notes. Remove `kluster_render`'s image rewrite from `scripts/lib-kluster.sh` if nothing calls it. Remove the deleted files from the `scripts` tier's paths in `system-flow.yaml` (with `flai manifest set`) and from `scripts/README.md`. It waits for the deploy task, after which nothing applies them; it runs beside the provision task.

## Done when

- `git grep` finds none of the eleven file names outside `wip/` and the archive
- `flai test scripts/check-harness-tower-urls.sh` passes, or the check is gone with its reason in the Notes

## Notes
