---
id: T-0314
type: task
nature: improvement
title: integration/scripts/provision.sh keeps only the chart's prerequisites, leaving bundles and policy grants to the hook
status: cancelled
parent: S-0072
owner: bytepunx
created: 2026-11-29T13:48:41Z
updated: 2026-12-02T20:30:33Z
transitions:
  - to: cancelled
    at: 2026-12-02T20:30:33Z
    by: alex
stream: S-0072
tags: [integration]
touches: [integration/scripts/provision.sh, integration/scripts/lib-secrets.sh]
after: [T-0313]
---
# T-0314 integration/scripts/provision.sh keeps only the chart's prerequisites, leaving bundles and policy grants to the hook

## Work

Remove from `integration/scripts/provision.sh` the four `signet policy create` grants and the bundle push, which the chart's hook does now (S-0069), and keep what the chart names as prerequisites: `admin-rbac.yaml`, the hook's operator token and its Secret, and the RabbitMQ vhost and users (S-0070). Make `integration/scripts/lib-secrets.sh` give the generated secrets to the values the deploy passes, not to a signet push. It waits for the deploy task, which takes those secrets.

## Done when

- `provision.sh` calls no `signet policy create` and pushes no bundle, and `bash -n` passes on both files
- The secrets the hook writes on the static harness are the ones `lib-secrets.sh` generates, shown in this task's Notes by key names only

## Notes
- 2026-12-02T20:30:33Z: moved to cancelled: S-0072 was rewritten to delete the static path, not port it to the chart (TH-0126, TH-0132)
