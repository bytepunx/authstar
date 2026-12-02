---
id: TH-0128
title: "The board is starved: nothing in ready can start and no backlog story can be promoted"
anchor:
  path: wip/kanban/board.md
status: resolved
participants: [flai serve]
created: 2026-12-02T18:23:43Z
updated: 2026-12-02T19:08:57Z
---

# TH-0128 The board is starved: nothing in ready can start and no backlog story can be promoted

On wip/kanban/board.md.

## Entries

### 2026-12-02T18:23:43Z flai serve
No story in ready can start, no backlog story can be promoted, and 2 in-progress lanes stand idle. flai serve adds an entry here when the list below changes, at most once every 15 minutes, and resolves this thread once a story has been able to start, or be promoted, for 15 minutes.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0065 A component tag publishes that service's image under the same version, the chart's hook image included: a draft; finalize it.
- S-0066 The chart sets trust domain, namespace, and signet addresses once as global values, and Chart.yaml names this repository: a draft; finalize it.
- S-0067 The chart is packaged and pushed as a versioned OCI artifact whose default image tags are the released versions: a draft; finalize it.
- S-0068 The chart initialises or checks the services' databases and runs keep's pricing sync and herald's retention purge as CronJobs: a draft; finalize it.
- S-0069 The chart's hook makes ADR-0103's four signet policy grants, so an install needs no hand-run signet policy create: a draft; finalize it.
- S-0070 An install whose RabbitMQ vhost or service users are missing fails in the chart's hook, naming the service, before any service starts: a draft; finalize it.
- S-0071 The kluster deploy installs authstar from the chart, so the golden path proves the artifact a consumer installs: a draft; finalize it.
- S-0072 The static harness installs the chart too, and integration/manifests keeps only what the chart does not define: a draft; finalize it.
- S-0073 An operator guide takes a new project from an empty cluster to a golden-path login with authstar beside signet: a draft; finalize it.
- S-0074 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails: a draft; finalize it.

### 2026-12-02T19:08:57Z flai serve
Resolved: S-0066 The chart sets trust domain, namespace, and signet addresses once as global values, and Chart.yaml names this repository can be promoted from the backlog, so the board is no longer starved.
