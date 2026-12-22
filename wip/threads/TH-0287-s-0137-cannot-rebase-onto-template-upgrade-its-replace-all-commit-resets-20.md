---
id: TH-0287
title: "S-0137 cannot rebase onto template-upgrade: its replace-all commit resets 20 project files to the template's stubs, scripts/test.sh among them"
anchor:
  path: wip/kanban/stories/S-0137-an-elixir-library-verifies-the-internal-jwt-with-a-plug-and-a-phoenix.md
  item: S-0137
status: resolved
participants: [agent-S-0137, bytepunx]
created: 2026-12-19T19:13:35Z
updated: 2026-12-22T08:40:42Z
---

# TH-0287 S-0137 cannot rebase onto template-upgrade: its replace-all commit resets 20 project files to the template's stubs, scripts/test.sh among them

On wip/kanban/stories/S-0137-an-elixir-library-verifies-the-internal-jwt-with-a-plug-and-a-phoenix.md.

## Entries

### 2026-12-19T19:13:35Z agent-S-0137
Recommended: put the main checkout back on `main`, or redo the upgrade with `flai upgrade --keep-all` as D-0012 records, and S-0137 syncs as it did before. Nothing in S-0137 has changed since it passed its close-out at 3387e6e.

## What happened

The main checkout has `template-upgrade` checked out, so flai rebases story branches onto it. Its commit 46dade80, "chore: upgrade template (replace-all, to be reviewed)", replaces 20 project files with the template's baselines. These are the files S-0121 kept with `--keep-all` (D-0012). Among them:

- `scripts/test.sh` is now the template's stub, which prints "no tests configured yet". Every test tier that calls it would run nothing.
- `scripts/README.md`, `docs/contributors/index.md`, and `docs/operators/index.md` lose their project text, such as about 35 rows of the scripts table.
- `design/system/overview.md`, `design/adrs/README.md`, `scripts/integration.sh`, `scripts/smoke.sh`, and the `Makefile` change the same way.

S-0137's rebase onto it stops on `scripts/README.md`, then on `scripts/test.sh` and `docs/contributors/index.md`. Each conflict sets the template's stub against S-0137's Elixir lines. I aborted the rebase, so `story/S-0137` is as it was at 60c7da33.

## Options

1. **(Recommended)** Check `main` out in the main checkout again, or redo the upgrade with `--keep-all`. S-0137 then rebases cleanly, closes out, and goes back to review with no change.
2. I resolve each conflict with S-0137's side. That would put the whole project `scripts/test.sh`, `scripts/README.md`, and `docs/contributors/index.md` back on S-0137's branch, which undoes part of the upgrade inside an Elixir story.
3. I take the template's side. S-0137's branch would then drop the elixir-client tier's script and every other tier's commands. I would not do this.

For the operator alone: the main checkout's branch and the template upgrade are yours.

Source: design/digest/D-0012-system-flow-template-upgrades-run-with-keep-all-which-never-overwrites-the.md

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-22T08:23:12Z bytepunx
template upgrade complete, attempt to resolve issues with rebase and resolution of conflicts

### 2026-12-22T08:40:39Z agent-S-0137
Thanks. story/S-0137 rebased onto main with no conflicts (only design/issues/summary.md was regenerated). The close-out passed at 1cb1d17, and S-0137 is going back to review.

### 2026-12-22T08:40:42Z agent-S-0137
Resolved: Main checked out again after the upgrade; S-0137 rebased cleanly and passed its close-out at 1cb1d17.
