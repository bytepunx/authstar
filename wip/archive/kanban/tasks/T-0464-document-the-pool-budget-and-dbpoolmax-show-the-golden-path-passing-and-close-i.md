---
id: T-0464
type: task
nature: remediation
title: Document the pool budget and dbPoolMax, show the golden path passing, and close I-0093
status: done
parent: S-0113
owner: bytepunx
created: 2026-12-09T05:33:28Z
updated: 2026-12-09T15:43:25Z
transitions:
  - to: ready
    at: 2026-12-09T15:43:00Z
    by: agent-S-0113
  - to: in-progress
    at: 2026-12-09T15:43:00Z
    by: agent-S-0113
  - to: done
    at: 2026-12-09T15:43:25Z
    by: agent-S-0113
stream: S-0113
tags: [integration]
touches: [integration/README.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/summary.md, docs/operators/install.md]
after: [T-0461, T-0462, T-0463]
usage:
  source: log
  seconds: 25
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 3887
      cache_read: 1513675
      cache_write: 35350
      cost: 0.6551
---
# T-0464 Document the pool budget and dbPoolMax, show the golden path passing, and close I-0093

## Work

- Deploy S-0113's namespace with `kluster_deploy` and run its checks, beside another namespace's where the host has one, once a namespace is free. Record each run's commit, namespace, and result in the narrative. If no namespace frees, leave criterion 1 to the review's deploy, as D-0072 sets out, with the reason in S-0113's Notes.
- In `integration/README.md`, beside the shared Postgres's connection values, state the per-namespace connection budget: `dbPoolMax` 5 for tower, keep, and herald, about 15 connections a namespace plus a CronJob's, against `max_connections` 100; and that the Postgres's size is kluster's (`nano` preset), outside this repository (TH-0214).
- In `docs/operators/install.md`, document `<service>.config.dbPoolMax` for tower, keep, and herald: a whole number of 1 or more, 10 when unset.
- Close I-0093 with `flai issue close I-0093 --reason`, naming the cause, the fix, and the deploy that showed it.

It waits for the fix tasks, T-0461, T-0462, and T-0463, whose change it deploys and documents.

## Done when

- The golden path passes in S-0113's namespace with the fix deployed and the narrative records the run, or the live check is left to the review's deploy with the reason in Notes.
- `integration/README.md` states the per-namespace connection budget, and `docs/operators/install.md` documents `dbPoolMax`.
- I-0093 is closed with its reason.

## Notes
