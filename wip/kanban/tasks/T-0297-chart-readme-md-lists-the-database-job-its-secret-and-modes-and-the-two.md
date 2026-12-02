---
id: T-0297
type: task
nature: feature
title: chart/README.md lists the database Job, its Secret and modes, and the two CronJobs with their values
status: backlog
parent: S-0068
owner: bytepunx
created: 2026-11-29T13:46:40Z
updated: 2026-11-29T13:46:45Z
transitions: []
stream: S-0068
tags: [chart]
touches: [chart/README.md]
after: [T-0295, T-0296]
---
# T-0297 chart/README.md lists the database Job, its Secret and modes, and the two CronJobs with their values

## Work

Add to `chart/README.md` the database Job (when it runs, both modes, the Secret it reads and its keys, the hosts it reads) and the two CronJobs (schedule, time zone, switch), in the README's values tables. It waits for the database Job and the CronJobs, whose values it documents.

## Done when

- `chart/README.md` names every value the three add, and the markdown lint passes on it

## Notes
