---
id: T-0284
type: task
nature: feature
title: The golden path's restart wait counts a server listening again after its restart-lock line as the end of a restart, since the supervisor keeps the pod and its restart count
status: done
parent: S-0042
owner: alex
created: 2026-11-29T12:18:03Z
updated: 2026-11-29T12:18:52Z
transitions:
  - to: ready
    at: 2026-11-29T12:18:47Z
    by: agent-S-0042
  - to: in-progress
    at: 2026-11-29T12:18:47Z
    by: agent-S-0042
  - to: done
    at: 2026-11-29T12:18:52Z
    by: agent-S-0042
stream: S-0042
tags: []
touches: [integration/scripts/lib.sh]
usage:
  source: log
  seconds: 5
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 1
      output: 270
      cache_read: 97696
      cache_write: 1295
      cost: 0.0353
---

# T-0284 The golden path's restart wait counts a server listening again after its restart-lock line as the end of a restart, since the supervisor keeps the pod and its restart count

## Work

`wait_for_signet_restart` in `integration/scripts/lib.sh` ended a restart only when the pod's name or restart count changed. With the restart supervisor (T-0220, T-0222, T-0223), tower, herald, and keep restart inside the same container, so neither changes, and step 5's required waits would die after 120s. Add `relisten_logged`, true when the log since the step holds a listening line after the restart-lock line, and end the wait on it with the pods Ready. It waits for none of this story's tasks: it reads only the log lines the services already write. T-0224 waits for it, since the live run needs the wait.

## Done when

- The wait ends on a changed marker, as before for portcullis, or on a listening line after the restart-lock line, with every container Ready.
- The shell tiers `flai test` selects for `integration/scripts/lib.sh` pass.

## Notes
