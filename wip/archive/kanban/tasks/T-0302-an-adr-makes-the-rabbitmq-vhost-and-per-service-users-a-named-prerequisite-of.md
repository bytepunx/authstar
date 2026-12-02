---
id: T-0302
type: task
nature: feature
title: An ADR makes the RabbitMQ vhost and per-service users a named prerequisite of the chart, amending ADR-0012's provisioning Job
status: done
parent: S-0070
owner: bytepunx
created: 2026-11-29T13:47:18Z
updated: 2026-12-02T19:19:05Z
transitions:
  - to: ready
    at: 2026-12-02T19:16:43Z
    by: agent-S-0070
  - to: in-progress
    at: 2026-12-02T19:16:43Z
    by: agent-S-0070
  - to: done
    at: 2026-12-02T19:19:05Z
    by: agent-S-0070
stream: S-0070
tags: [hook]
touches: [design/adrs/README.md, design/adrs/0119-the-chart-provisions-no-rabbitmq-vhost-or-users-they-are-an-install.md]
usage:
  source: log
  seconds: 142
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 4844
      cache_read: 1500338
      cache_write: 25142
      cost: 0.5818
---
# T-0302 An ADR makes the RabbitMQ vhost and per-service users a named prerequisite of the chart, amending ADR-0012's provisioning Job

## Work

Write an ADR with `flai adr new`: the chart provisions no RabbitMQ users; the vhost and one user per service that reads a `rabbitmqUrl` (tower, keep, herald, lookout, chronicle), with the permissions each needs, are a prerequisite the operator makes; the hook checks them before it writes a bundle; and ADR-0012's post-install provisioning Job is left for a later option, for the reasons in the story's Notes. Index it in `design/adrs/README.md`. Set ADR-0012's `superseded_by` only if the new ADR replaces it whole. It waits for nothing and runs beside the check's code.

## Done when

- The ADR is accepted and indexed, names each service's user and permissions, and says how it amends ADR-0012

## Notes

`flai adr new` names the ADR's file; widen this task's touches with it when it is written.
