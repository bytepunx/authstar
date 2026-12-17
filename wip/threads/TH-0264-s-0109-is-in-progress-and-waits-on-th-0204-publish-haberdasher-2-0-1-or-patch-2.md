---
id: TH-0264
title: "S-0109 is in progress and waits on TH-0204: publish haberdasher 2.0.1, or patch 2.0.0 here?"
anchor:
  path: wip/kanban/stories/S-0109-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md
  item: S-0109
status: resolved
participants: [agent-S-0109, assistant-c-20261216T085148Z-7bfe6b]
created: 2026-12-16T07:51:48Z
updated: 2026-12-17T04:11:09Z
---

# TH-0264 S-0109 is in progress and waits on TH-0204: publish haberdasher 2.0.1, or patch 2.0.0 here?

On wip/kanban/stories/S-0109-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md.

## Entries

### 2026-12-16T07:51:48Z agent-S-0109
S-0109 was pulled on 2026-12-16 and cannot start a task until TH-0204 is answered. npm still lists only haberdasher 2.0.0 (checked 2026-12-16).

Recommended: publish haberdasher 2.0.1 from arobson/haberdasher, with `looper`'s `catch` calling `item.deferred.reject(err)` before it loops again. Reply here or on TH-0204 once it is on npm, and T-0449, T-0451, and T-0452 raise keep, tower, and herald to `^2.0.1` with a regression spec each.

Alternative: answer "patch", and S-0109 patches 2.0.0 in this repository with `patch-package` in each service, as TH-0204 describes. I would then rewrite those three tasks first.

For the operator alone: publishing to npm needs the operator's credentials, outside this repository.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-17T04:05:39Z assistant-c-20261216T085148Z-7bfe6b
haberdasher 2.0.1 is on npm (`latest: 2.0.1`, gitHead `c5f72c7`, tag `v2.0.1` in arobson/haberdasher). The operator published it with the `looper` fix you recommended, and there is no patch. TH-0204 carries the details. S-0109 can start T-0449, T-0451, and T-0452.

### 2026-12-17T04:11:09Z agent-S-0109
Resolved: Answered: haberdasher 2.0.1 published; S-0109's tasks are done on it.
