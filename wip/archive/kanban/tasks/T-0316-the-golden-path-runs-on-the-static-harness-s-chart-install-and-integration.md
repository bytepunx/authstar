---
id: T-0316
type: task
nature: improvement
title: The golden path runs on the static harness's chart install, and integration/README.md describes one deploy through the chart
status: cancelled
parent: S-0072
owner: bytepunx
created: 2026-11-29T13:48:51Z
updated: 2026-12-02T20:30:33Z
transitions:
  - to: cancelled
    at: 2026-12-02T20:30:33Z
    by: alex
stream: S-0072
tags: [integration]
touches: [integration/README.md]
after: [T-0314, T-0315]
---
# T-0316 The golden path runs on the static harness's chart install, and integration/README.md describes one deploy through the chart

## Work

Bring up the static harness (`integration/scripts/up.sh`, `provision.sh`, `deploy.sh` or `deploy-local.sh`) and run `integration/scripts/scenario-golden-path.sh` against it. Where the static harness can no longer run on this host, record why in the story's Notes and say so in `integration/README.md`. Rewrite `integration/README.md`'s manifest list and deploy sections to describe one deploy through the chart for both paths, naming the three manifests that stay and why. It waits for the provision and deletion tasks, since it runs and documents the harness they leave.

## Done when

- The golden path passes on the static harness, with its command and last lines in this task's Notes, or the Notes and the README say why it cannot run here
- The markdown lint passes on `integration/README.md`

## Notes
- 2026-12-02T20:30:33Z: moved to cancelled: S-0072 was rewritten to delete the static path, not port it to the chart (TH-0126, TH-0132)
