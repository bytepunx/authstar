---
id: T-0512
type: task
nature: remediation
title: keep's stripe-config spec finds the key-check warn line by its fields, not its message text
status: done
parent: S-0105
owner: alex
created: 2026-12-16T03:23:56Z
updated: 2026-12-16T03:24:31Z
transitions:
  - to: ready
    at: 2026-12-16T03:24:14Z
    by: agent-S-0105
  - to: in-progress
    at: 2026-12-16T03:24:14Z
    by: agent-S-0105
  - to: done
    at: 2026-12-16T03:24:31Z
    by: agent-S-0105
stream: S-0105
tags: []
touches: [keep/spec/behavior/stripe-config.spec.ts]
usage:
  source: log
  seconds: 17
  estimated: true
  priced_by: estimate
  models: []
---
# T-0512 keep's stripe-config spec finds the key-check warn line by its fields, not its message text

## Work

- In `keep/spec/behavior/stripe-config.spec.ts`, find the key check's warn line by its `outcome` field rather than by its message text, as `logging.md` says a test that depends on a log line pins the field names.

Found in the review of T-0440. Waits for no task: the other tasks are done.

## Done when

- The spec selects the warn line by its fields, and `flai test` passes on it.

## Notes
