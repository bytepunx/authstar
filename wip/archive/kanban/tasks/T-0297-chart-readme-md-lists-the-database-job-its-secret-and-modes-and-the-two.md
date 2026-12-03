---
id: T-0297
type: task
nature: feature
title: chart/README.md lists the database Job, its Secret and modes, and the two CronJobs with their values
status: done
parent: S-0068
owner: bytepunx
created: 2026-11-29T13:46:40Z
updated: 2026-12-03T21:06:01Z
transitions:
  - to: ready
    at: 2026-12-03T21:04:45Z
    by: agent-S-0068
  - to: in-progress
    at: 2026-12-03T21:04:45Z
    by: agent-S-0068
  - to: done
    at: 2026-12-03T21:06:01Z
    by: agent-S-0068
stream: S-0068
tags: [chart]
touches: [chart/README.md]
after: [T-0295, T-0296]
usage:
  source: log
  seconds: 76
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 6484
      cache_read: 2481586
      cache_write: 31500
      cost: 0.8581
---
# T-0297 chart/README.md lists the database Job, its Secret and modes, and the two CronJobs with their values

## Work

Add to `chart/README.md` the database Job (when it runs, both modes, the Secret it reads and its keys, the hosts it reads) and the two CronJobs (schedule, time zone, switch), in the README's values tables. It waits for the database Job and the CronJobs, whose values it documents.

## Done when

- `chart/README.md` names every value the three add, and the markdown lint passes on it

## Notes
