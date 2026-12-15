---
id: TH-0223
title: S-0116's state job S-0116-20261211T072350Z waits on another job
anchor:
  path: wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md
  item: S-0116
status: resolved
participants: [flai serve]
created: 2026-12-11T07:39:42Z
updated: 2026-12-11T07:42:43Z
---

# TH-0223 S-0116's state job S-0116-20261211T072350Z waits on another job

On wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md.

## Entries

### 2026-12-11T07:39:42Z flai serve
S-0116's state job S-0116-20261211T072350Z, run for the state review, has waited 15m on another job: the kluster deploy of S-0116 at 4df7002db07d since 07:23:50Z, held for the upgrade to flai 1.115.63. flai serve reports a job that waits past 15m.

It may not end soon: the kluster pass holds its jobs while flai serve waits to upgrade to flai 1.115.63.

What you can do:

- `flai kluster deployments` shows what the kluster pass deployed of S-0116 and at which commit, and `flai checks status S-0116` its last checks run.
- A new commit on story/S-0116 ends the job, and a state job starts at the new head.
- Sending S-0116 back out of review with `flai move S-0116 <state> --reason "<why>"` ends the job.
- Otherwise the job ends at flai serve's limit of 2h, its step failed.

flai serve resolves this thread once the job no longer waits on it.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-11T07:42:43Z flai serve
Resolved: the wait ended: S-0116's state job S-0116-20261211T072350Z waits on the kluster checks of S-0116 at 4df7002db07d since 07:42:31Z, held for the upgrade to flai 1.115.63 now.
