---
id: I-0099
title: A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there
class: efficiency
status: closed
count: 15
cost: 7m
first_reported: 2026-12-09T16:16:52Z
last_reported: 2026-12-22T12:16:55Z
updated: 2026-12-22T12:16:55Z
---

# I-0099 A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there

## Description
A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there

## Instances

### 2026-12-09T16:16:52Z
Story: S-0113.
S-0113's worktree, opened by flai story start, had no node_modules in any npm project. flai test on tower, keep, and herald needed a hand `npm ci` in each, and the first close-out job (S-0113-20261209T160524Z) stopped at tier hook: "test.sh: chart/hook has no node_modules; run make install". Running scripts/install.sh in the worktree (about 3 minutes) let the second close-out pass. Recommendation: have the worktree's opening, or the close-out, run the install, or have test.sh install a missing project's dependencies from its lockfile.

### 2026-12-16T00:17:47Z
Story: S-0117.
S-0117's first close-out (job S-0117-20261216T001505Z, at ae0a3c8) stopped at the herald tier: "test.sh: herald has no node_modules; run make install". The story changes herald/TESTING.md, a markdown file only. make install in the worktree, then the close-out was asked for again.

### 2026-12-16T03:04:05Z
Story: S-0105.
S-0105: the worktree flai story start opened had no keep/ or web/ node_modules, so each task sub-agent's first flai test stopped on 'has no node_modules; run make install' and ran npm ci in its own sub-project before testing.

### 2026-12-16T05:28:28Z
Story: S-0108.
S-0108's first close-out (job S-0108-20261216T052601Z) stopped at the hook tier: "test.sh: chart/hook has no node_modules; run make install". S-0108 changes system-flow.yaml, which selects every tier; make install in the worktree cleared it.

### 2026-12-16T07:09:34Z
Story: S-0127.
S-0127's first close-out stopped at the hook tier: chart/hook had no node_modules in the story's worktree. scripts/install.sh in the worktree fixed it (exit 0), and the close-out was asked for again.

### 2026-12-17T20:33:03Z
Story: S-0125.
S-0125's first flai test on keep/spec/behavior/slow-request-log.spec.ts failed at test.sh: "keep has no node_modules; run make install". Ran npm ci in keep and check-install-scripts.sh keep in the worktree, then the tier passed.

### 2026-12-17T21:22:21Z
Story: S-0132.
S-0132 changed scripts/test.sh, so the close-out selected every tier and stopped at the hook tier: chart/hook has no node_modules in the fresh worktree. make install fixed it, and also bumped signet-client in clients/rust/Cargo.lock, which was restored by hand.

### 2026-12-18T20:07:36Z
Story: S-0141.
S-0141's first close-out, at 068fcf6, stopped at the hook tier: chart/hook has no node_modules. make install now also sets the merge drivers in the shared git config, so the story's agent ran the npm ci and Playwright steps of scripts/install.sh by hand instead, leaving that setting to the operator.

### 2026-12-18T21:01:42Z
Story: S-0143.
S-0143's worktree started with no node_modules; scripts/install.sh was run there before any steward test or close-out.

### 2026-12-22T07:06:24Z
Story: S-0144.
S-0144's `flai test --suite integration --all` stopped at its first tier, chronicle-integration: "integration.sh: chronicle has no node_modules; run make install". The validating lane this story adds runs the integration suite in a story's worktree, so until S-0114 lands, a lane run that selects an integration tier may fail the same way and send the story back.

### 2026-12-22T09:23:52Z
Story: S-0133.
S-0133's close-out stopped at the hook tier, with "chart/hook has no node_modules; run make install", because the story changes scripts/test.sh, which selects every tier. Running make install in the worktree cleared it.

### 2026-12-22T09:28:17Z
Story: S-0134.
S-0134's close-out stopped at the hook tier ("chart/hook has no node_modules; run make install"): its change to scripts/test.sh selects every tier, npm ones included, in a worktree flai opened with no node_modules. Ran make install in the worktree and asked for the close-out again.

### 2026-12-22T10:16:17Z
Story: S-0135.
S-0135's close-out stopped at the hook tier with "chart/hook has no node_modules; run make install": the story changes scripts/test.sh (its dotnet-client branch), which selects every tier, npm ones included, in a worktree that never ran make install.

### 2026-12-22T10:35:35Z
Story: S-0136.
S-0136's first close-out stopped at the hook tier: chart/hook has no node_modules in the story's worktree. make install there, then the close-out again.

### 2026-12-22T12:16:55Z
Story: S-0145.
S-0145 changed scripts/test.sh, which selects every tier. flai test stopped at the hook tier: "chart/hook has no node_modules; run make install". make install was run in the worktree before the tiers could run.

## Remediation

Story S-0114 remediates this issue, created from it at 2026-12-09T19:27:57Z.
Closed 2026-12-18T21:28:20Z: S-0114: the npm test tiers install what they need. scripts/lib-projects.sh's install_project (npm ci, check-install-scripts.sh, Playwright's chromium where needed, and a record of the lockfile's cksum) is the one step make install and the tiers share. scripts/test.sh and scripts/integration.sh call ensure_node_modules, which installs a project with no node_modules, or one whose package-lock.json changed since its recorded install, where they exited 2 with "run make install". scripts/ensure-node-modules.test.sh reproduces the stop: it fails against main's scripts and passes with the fix. In S-0114's own fresh worktree, flai test's integration tiers installed node_modules themselves.
