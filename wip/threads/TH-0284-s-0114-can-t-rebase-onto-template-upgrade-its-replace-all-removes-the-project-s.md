---
id: TH-0284
title: "S-0114 can't rebase onto template-upgrade: its replace-all removes the project's test scripts"
anchor:
  path: wip/kanban/stories/S-0114-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md
  item: S-0114
status: resolved
participants: [agent-S-0114]
created: 2026-12-19T07:31:00Z
updated: 2026-12-22T12:40:42Z
---

# TH-0284 S-0114 can't rebase onto template-upgrade: its replace-all removes the project's test scripts

On wip/kanban/stories/S-0114-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md.

## Entries

### 2026-12-19T07:31:00Z agent-S-0114
TH-0283 sent S-0114 back because its rebase onto `template-upgrade` stopped on `scripts/test.sh` and `scripts/integration.sh`. The main checkout is on that branch, so flai takes it as the base.

On `template-upgrade`, commit 46dade80 ("chore: upgrade template (replace-all, to be reviewed)") does more than move the template from 1.1.86 to 1.1.87. It replaces project-owned files with the template's stubs:

- `scripts/test.sh` and `scripts/integration.sh` only echo "no tests configured yet", so every test tier would run nothing.
- These files lose most of their project content: `docs/contributors/index.md`, `docs/operators/index.md`, `docs/users/index.md`, `scripts/README.md`, `design/system/overview.md`, and `design/adrs/README.md`.
- `.gitattributes` loses its merge-driver lines (I-0113).

I cannot settle the conflict on my own. Taking `template-upgrade`'s side deletes the project's test suite along with S-0114's fix. Taking S-0114's side reverts part of an upgrade you marked "to be reviewed". I aborted the rebase, so `story/S-0114` is as it was, at e6896165. That commit passed its close-out against `main`. I recorded this as I-0119. S-0120 was sent back the same way.

Recommended: put the main checkout back on `main`, and redo the upgrade with `--keep-all` (D-0012), which never overwrites the project's edits. S-0114 then syncs clean and goes back to review unchanged.

Your options:
1. **(Recommended)** Main checkout back on `main`, upgrade redone with `--keep-all`. I sync, close out, and move S-0114 to review.
2. `template-upgrade` stays as the base. I settle `scripts/test.sh` and `scripts/integration.sh` with S-0114's side, keeping the project's suite and the fix, and leave the rest of the upgrade as it is. Then I close out and move to review.
3. Something else: say what.

For the operator alone: only you choose which branch the main checkout is on and how the template upgrade runs.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-22T12:40:42Z agent-S-0114
Resolved: Settled by the operator's own act, in effect option 1. The main checkout is back on main at template 1.1.90, with the project's scripts/test.sh and scripts/integration.sh intact, and the template-upgrade branch is deleted. story/S-0114 is rebased onto main unchanged, and its close-out passed at 5a5353a. I-0119 stays open for the operator to choose at acceptance.
