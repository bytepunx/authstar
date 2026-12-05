---
id: T-0327
type: task
nature: improvement
title: integration/README.md describes one deploy through the chart, scripts/README.md drops the removed rows, and the golden path passes in s-0072 at the story's head
status: done
parent: S-0072
owner: bytepunx
created: 2026-12-02T20:28:22Z
updated: 2026-12-05T19:52:35Z
transitions:
  - to: ready
    at: 2026-12-05T19:49:57Z
    by: agent-S-0072
  - to: in-progress
    at: 2026-12-05T19:49:57Z
    by: agent-S-0072
  - to: done
    at: 2026-12-05T19:52:35Z
    by: agent-S-0072
stream: S-0072
tags: [integration]
touches: [integration/README.md, scripts/README.md, chart/README.md]
after: [T-0325, T-0315, T-0326, T-0356]
usage:
  source: log
  seconds: 158
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 64
      output: 19822
      cache_read: 5731531
      cache_write: 106656
      cost: 2.2169
---
# T-0327 integration/README.md describes one deploy through the chart, scripts/README.md drops the removed rows, and the golden path passes in s-0072 at the story's head

## Work

Criteria 6 and 7. Rewrite `integration/README.md` so it describes one deploy, `flai kluster deploy` through the chart: its directory layout, the provisioning and deployment flow, what is provisioned per service, the tenant's JWKS host, and the live verification sections that document `up.sh`, `provision.sh`, `deploy.sh`, `deploy-local.sh`, or the deleted manifests. Name the three manifests that stay, `00-namespace.yaml`, `admin-rbac.yaml`, and `18-ws-echo.yaml`, and why. Drop from `scripts/README.md` any row left naming a removed script, function, or check.

Then deploy the story's head with `flai kluster deploy S-0072 --job` and run the checks with `flai checks run S-0072 --job`, and record the outcome and log path in this task's Notes. It waits for T-0325, T-0315, and T-0326, since it documents and proves what they leave.

## Done when

- The markdown lint passes on both READMEs, and neither names a deleted file but to say it was removed
- The kluster deploy and the golden-path checks pass in `s-0072` at the story's head, with the job ids in this task's Notes

## Notes
