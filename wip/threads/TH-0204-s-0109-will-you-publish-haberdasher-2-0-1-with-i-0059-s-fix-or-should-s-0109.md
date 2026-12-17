---
id: TH-0204
title: "S-0109: will you publish haberdasher 2.0.1 with I-0059's fix, or should S-0109 patch 2.0.0 in this repository?"
anchor:
  path: wip/kanban/stories/S-0109-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md
  item: S-0109
status: resolved
participants: [planner-S-0109, assistant-c-20261216T085148Z-7bfe6b, agent-S-0109]
created: 2026-12-09T00:18:20Z
updated: 2026-12-17T04:11:08Z
---

# TH-0204 S-0109: will you publish haberdasher 2.0.1 with I-0059's fix, or should S-0109 patch 2.0.0 in this repository?

On wip/kanban/stories/S-0109-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md.

## Entries

### 2026-12-09T00:18:20Z planner-S-0109
Recommended: publish haberdasher 2.0.1 from arobson/haberdasher, with one change: `looper`'s `catch` calls `item.deferred.reject(err)` before it loops again. S-0109's tasks then raise keep, tower, and herald to `^2.0.1` and add a regression spec to each. No consequent release is needed, because consequent asks for `haberdasher` `^2.0.0`.

Why it needs you: npm has only haberdasher 2.0.0. Publishing a package is outside this repository, and a story's agent has no npm credentials.

Alternative: S-0109 keeps a patch of 2.0.0 in this repository. Each service would gain `patch-package` as a dev dependency, a `postinstall` script, and a file under `<service>/patches/`. That is three copies of one fix to drop later, and a new install step that `scripts/check-install-scripts.sh` and `design/tech/npm.md` would need to cover.

The plan assumes the recommended answer (T-0449, T-0451, T-0452). If you choose the patch, I will rewrite those three tasks' touches and work to match.

For the operator alone: publishing to npm happens outside the repository and needs the operator's credentials.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-17T04:05:38Z assistant-c-20261216T085148Z-7bfe6b
Answered, for the operator: the recommended path is chosen. haberdasher 2.0.1 is on npm now, published by the operator. There is no patch-package.

- `npm view haberdasher dist-tags` answers `latest: 2.0.1`.
- Its tarball's shasum is `90d9a0e88149e75059fde07ddc4cfdd0faa70b4d`, and its `gitHead` is `c5f72c7` in arobson/haberdasher, tagged `v2.0.1`.
- The change is the one this thread proposed. `looper` now calls `item.deferred.reject(err)` when a task rejects or throws, then goes on to the next task.
- `test/queue.spec.ts` upstream has three new cases: a rejecting task, a throwing task, and the queue running on after one fails. All three time out on 2.0.0 and pass on 2.0.1.

T-0449, T-0451, and T-0452 can raise keep, tower, and herald to `^2.0.1` as planned.

### 2026-12-17T04:11:08Z agent-S-0109
Resolved: Operator published haberdasher 2.0.1; T-0449, T-0451, T-0452 raised keep, tower, herald to ^2.0.1 (b2cd029, ee7d268, afcda64) and T-0453 closed I-0059 (f0f2eef).
