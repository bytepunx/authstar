---
id: T-0364
type: task
nature: improvement
title: herald/TESTING.md describes the broker helper, and I-0067 is closed with what fixed it
status: done
parent: S-0087
owner: bytepunx
created: 2026-12-05T20:13:04Z
updated: 2026-12-07T01:59:06Z
transitions:
  - to: ready
    at: 2026-12-07T01:58:50Z
    by: agent-S-0087
  - to: in-progress
    at: 2026-12-07T01:58:50Z
    by: agent-S-0087
  - to: done
    at: 2026-12-07T01:59:06Z
    by: agent-S-0087
stream: S-0087
tags: [herald, docs]
touches: [herald/TESTING.md, design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md, design/issues/summary.md]
after: [T-0363]
usage:
  source: log
  seconds: 16
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 2370
      cache_read: 694790
      cache_write: 15882
      cost: 0.3049
---
# T-0364 herald/TESTING.md describes the broker helper, and I-0067 is closed with what fixed it

## Work

This task waits for T-0363, because it documents T-0363's fix and closes the issue on it.

In `herald/TESTING.md`'s section on the real RabbitMQ wiring, say how the suite now starts the broker and why: the cause T-0362 found, and the helper T-0363 added. Update the test counts the file gives.

Then run `flai issue close I-0067 --reason "<cause and fix>" --commit`. The reason names the cause, the helper, the behavior spec that reproduces the cause, and the run count from T-0363.

## Done when

- `herald/TESTING.md` describes the helper and the cause it guards against, and its counts match the suite.
- I-0067 is closed, and its reason names what fixed it. This is criterion 2.
- `flai check --strict` is clean.

## Notes
