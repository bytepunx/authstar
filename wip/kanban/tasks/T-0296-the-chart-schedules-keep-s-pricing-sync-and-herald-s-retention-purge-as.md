---
id: T-0296
type: task
nature: feature
title: The chart schedules keep's pricing sync and herald's retention purge as CronJobs from the global signet values, each switchable
status: backlog
parent: S-0068
owner: bytepunx
created: 2026-11-29T13:46:37Z
updated: 2026-11-29T13:46:37Z
transitions: []
stream: S-0068
tags: [chart]
touches: [chart/templates/keep/pricing-sync-cronjob.yaml, chart/templates/herald/retention-purge-cronjob.yaml, chart/values.yaml, chart/tests/render.test.sh]
after: [T-0295]
---
# T-0296 The chart schedules keep's pricing sync and herald's retention purge as CronJobs from the global signet values, each switchable

## Work

Write `chart/templates/keep/pricing-sync-cronjob.yaml` and `chart/templates/herald/retention-purge-cronjob.yaml` from `integration/manifests/11-keep-pricing-sync-cronjob.yaml` and `12-herald-retention-purge-cronjob.yaml`: the same schedule, time zone, `restartPolicy`, command (`node dist/sync-pricing.js`, `node dist/purge-retention.js`), and service account, with each service's image helper and the signet environment from the global values S-0066 adds. Add `keep.pricingSync` and `herald.retentionPurge` to `chart/values.yaml` with `enabled`, `schedule`, and `timeZone`. Extend `chart/tests/render.test.sh` to check both, on and off. It waits for the database task because both change `chart/values.yaml` and the render test.

## Done when

- `flai test chart/templates/keep/pricing-sync-cronjob.yaml` passes
- The rendered CronJobs match the integration manifests' schedule, time zone, command, and service account, compared in the test

## Notes
