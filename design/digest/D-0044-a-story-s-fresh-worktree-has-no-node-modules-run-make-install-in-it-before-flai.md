---
id: D-0044
title: "A story's fresh worktree has no node_modules: run make install in it before flai test, whose tier stops on a project with none"
kind: decision
sources: [S-0025, S-0017, I-0010, S-0018, S-0027, S-0030, S-0063, S-0060, S-0064, S-0091, S-0097, S-0093, S-0102, S-0114, I-0099, S-0125, S-0138, S-0141, S-0143, S-0144]
topics: [testing, node, workflow, all]
paths: [scripts/install.sh, scripts/test.sh, scripts/lib-projects.sh, Makefile, clients/typescript/package.json, scripts/integration.sh, scripts/ensure-node-modules.test.sh, docs/contributors/index.md, design/tech/npm.md]
date: 2026-11-14
status: absorbed
absorbed_by: design/tech/npm.md
asked_again: []
cited: [S-0027, S-0114, T-0465, T-0470, TH-0219]
---

# D-0044 A story's fresh worktree has no node_modules: run make install in it before flai test, whose tier stops on a project with none

A story's worktree starts without any project's `node_modules`, so `flai test` in a fresh worktree refuses or fails on the first project it runs with nothing installed: `scripts/test.sh` stops with "has no node_modules; run make install".

Two stories met it and did the same thing. S-0025's narrative: "Ran make install in the worktree: flai test refused to run without chart/hook's node_modules. It installs into the worktree only." S-0017's: "Running make install in the worktree: the only test tier (scripts/test.sh) runs every npm project and stops on a project with no node_modules (I-0010)."

Since S-0018 (accepted 2026-11-15) the tiers are per project (D-0051), so `flai test` needs `node_modules` only in the projects a change touches. A change to `scripts/test.sh` or `scripts/lib-projects.sh` still selects every tier, and so every project. S-0027 (accepted 2026-11-21) changed `scripts/test.sh` and did the same: "Ran make install in the worktree before flai test and the close-out, as D-0044 says: a change to scripts/test.sh selects every project's tier."

S-0030 (accepted 2026-11-28) skipped this step and paid for it with a wasted close-out: "The first close-out stopped at the `hook` tier because the worktree had no `node_modules`. Changing `scripts/test.sh` selects every project's tier, so `scripts/install.sh` was run in the worktree, and the second close-out passed." So a story that changes `scripts/test.sh` should install before its first close-out, not after it fails.

A story that changes one project needs only that project installed. S-0063 (accepted 2026-11-28) changed keep alone, and its narrative records: "keep's worktree had no node_modules, so flai test failed until `npm ci` in keep/ (scripts/install.sh's step for keep)." S-0060 (accepted 2026-11-28) changed tower alone and did the same: its task sub-agent "ran npm ci in tower/ because the worktree had no node_modules." S-0091 (accepted 2026-12-07) changed keep, tower, and herald, and installed those three alone: "Installed keep's, tower's, and herald's node_modules in the worktree with npm ci and scripts/check-install-scripts.sh, as scripts/install.sh does: the worktree had none, so flai test refused to run their tiers."

An install goes stale when `flai stream sync` brings a dependency bump from main. S-0064 (accepted 2026-12-02) recorded under Decisions: "After the sync brought S-0049's consequent-postgres 2.1.0 bump, tower's worktree node_modules were stale (tsc: 'pool' not in Config); reran npm ci in tower and check-install-scripts.sh, both passed. Not a defect: the worktree install predated the sync." So after a sync that changes a project's `package-lock.json`, run `npm ci` in that project again before `flai test`.

`make install` runs `scripts/install.sh`: `npm ci` in every npm project and `cargo fetch` for portcullis (`docs/contributors/index.md`). The npm 12 install-script approvals it needs are in D-0028.

S-0097 (accepted 2026-12-08) changed one tower spec and installed tower alone: "Installed tower's node_modules in the worktree with npm ci (scripts/install.sh's step for tower) so flai test could run the tower tier."

S-0093 (accepted 2026-12-08) changed `scripts/test.sh` and met it as S-0030 did: "The first close-out stopped at the hook tier because the new worktree had no node_modules; ran scripts/install.sh in the worktree (no tracked change) and the second close-out passed."

S-0102 (accepted 2026-12-16) ran two tasks as parallel sub-agents. Each installed the `node_modules` its own tier needed. Its narrative's Decisions: "Each installed node_modules in the worktree for its tier (S-0114's known gap)." S-0114 is the story drafted to close the gap.

S-0125 (accepted 2026-12-17) changed one keep spec and installed keep alone, while S-0114 was still in ready: "Ran npm ci in keep in the worktree to get past the missing node_modules (I-0099, bumped)." I-0099 is the issue S-0114 remediates; until it lands, record an instance on I-0099 when a worktree's missing `node_modules` costs a run.

S-0138 (accepted 2026-12-18) changed `clients/typescript/core` and installed that workspace alone: "Installed clients/typescript's node_modules in the worktree with npm ci (I-0090 / S-0114 friction: a fresh worktree has none)."

S-0141 (accepted 2026-12-18) changed `scripts/test.sh`, so its close-out selected every tier, and its first close-out stopped at the hook tier on a worktree with no `node_modules` (I-0099, bumped). By then `make install` also wrote the merge drivers into the git config every worktree shares, so its agent did not run it: "I ran scripts/install.sh's npm ci and Playwright steps by hand rather than make install, which now also writes the merge drivers into the shared git config, the operator's to set." Since S-0141, install a worktree with `scripts/install.sh`'s per-project steps, not `make install` (D-0200).

S-0143 (accepted 2026-12-18) changed steward's e2e specs and installed before its first test run, as this entry says, while S-0114 was in progress on I-0099: "Installed the worktree's dependencies with scripts/install.sh before any test run (I-0099)." D-0200 says which of scripts/install.sh's steps a story's agent runs.

S-0144 (accepted 2026-12-22) ran `flai test --suite integration --all` for a criterion, which runs the five Node integration tiers, and its first run "stopped at chronicle for want of node_modules (I-0099, bumped)"; it passed after `npm ci` in the five projects. A suite run across projects needs each of them installed, as a change to `scripts/test.sh` does.

Since S-0114 (accepted 2026-12-22) this step is no longer needed: a project's test tier installs its own `node_modules`. `scripts/test.sh` and `scripts/integration.sh` call `lib-projects.sh`'s `ensure_node_modules`, which runs `install_project` (the one step `make install` and the tiers share: `npm ci`, `check-install-scripts.sh`, and Playwright's chromium where needed) for a project with no `node_modules`, or one whose `package-lock.json` changed since its recorded install, as after a sync that brought a dependency bump. Before S-0114 the tiers exited 2 with "run make install" there. S-0114's narrative records the record's shape under Decisions: "The lockfile record is node_modules/.authstar-lockfile holding `cksum` of package-lock.json (POSIX, no extra tool); written only after npm ci and check-install-scripts.sh pass, so a failed install leaves no record. A node_modules with no record (CI's own npm ci, or an install made before this change) is trusted, as the planner proposed, so existing checkouts are not reinstalled." `scripts/ensure-node-modules.test.sh`, in the `scripts` tier, reproduces I-0099, which S-0114 closed. `docs/contributors/index.md` § Running the tests now states the behaviour: "`make install` beforehand is not needed."

Source: S-0025, S-0017, I-0010, S-0018, S-0027, S-0030, S-0063, S-0060, S-0064 (`wip/archive/agents/S-0064.md` § Decisions), S-0091 (`wip/archive/agents/S-0091.md` § Decisions), S-0097 (`wip/archive/agents/S-0097.md` § Decisions), S-0093 (`wip/archive/agents/S-0093.md` § Decisions), S-0102 (`wip/archive/agents/S-0102.md` § Decisions), S-0114 (`wip/archive/agents/S-0114.md` § Decisions), I-0099, S-0125 (`wip/archive/agents/S-0125.md` § Decisions), S-0138 (`wip/archive/agents/S-0138.md` § Decisions), S-0141 (`wip/archive/agents/S-0141.md` § Decisions), S-0143 (`wip/archive/agents/S-0143.md` § Decisions); S-0144 (`wip/archive/agents/S-0144.md` § Decisions).
