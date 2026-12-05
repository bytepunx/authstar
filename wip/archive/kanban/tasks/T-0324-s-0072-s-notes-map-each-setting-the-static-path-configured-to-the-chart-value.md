---
id: T-0324
type: task
nature: research
title: S-0072's Notes map each setting the static path configured to the chart value that expresses it, and nothing outside this repository calls the static scripts
status: done
parent: S-0072
owner: bytepunx
created: 2026-12-02T20:27:59Z
updated: 2026-12-05T19:40:29Z
transitions:
  - to: ready
    at: 2026-12-05T19:36:59Z
    by: agent-S-0072
  - to: in-progress
    at: 2026-12-05T19:37:00Z
    by: agent-S-0072
  - to: done
    at: 2026-12-05T19:40:29Z
    by: agent-S-0072
stream: S-0072
tags: [integration]
usage:
  source: log
  seconds: 209
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 24
      output: 7350
      cache_read: 2125193
      cache_write: 39547
      cost: 0.822
---
# T-0324 S-0072's Notes map each setting the static path configured to the chart value that expresses it, and nothing outside this repository calls the static scripts

## Work

Criterion 5, before anything is deleted. Read `integration/manifests/01-db-init-job.yaml`, `10-tower.yaml` to `17-portcullis.yaml`, the keep and herald CronJob manifests, `integration/scripts/deploy.sh`, `deploy-local.sh`, and `provision.sh` against `chart/values.yaml`, `chart/templates/`, and `integration/values/kluster.yaml` as S-0068 and S-0071 leave them on main. For each service, write a row in a table under a `### Static path against the chart` heading in S-0072's Notes: image, replicas, resources, ports and probes, environment, config, secrets, pull secret, TLS (the `authstar-tls` Secret, the tls-front sidecar, hostAliases, `NODE_EXTRA_CA_CERTS`), the database Job, and the two CronJob schedules (`0 4 * * *` and `0 5 * * *`), each with the chart value that expresses it. A row with no chart value is a gap.

Then search `bytepunx/deploy` (`apps/authstar-platform`) and kluster's `authstar` profile for the five script names and the manifest paths, with `gh search code` or a local clone, and write what you searched and found in the same section.

If there is a gap or an outside caller, post it on TH-0126, block this task with `flai block`, and end until it is answered. It waits for nothing in this story.

## Done when

- S-0072's Notes hold the table, one row per service, and every setting names a chart value, or TH-0126 names each gap and has been answered
- The Notes name the searches of `bytepunx/deploy` and kluster's `authstar` profile and what they found

## Notes
