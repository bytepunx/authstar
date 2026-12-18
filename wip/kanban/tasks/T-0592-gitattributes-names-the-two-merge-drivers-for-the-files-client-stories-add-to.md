---
id: T-0592
type: task
nature: improvement
title: ".gitattributes names the two merge drivers for the files client stories add to side by side, make install configures them, and a rebase test reproduces I-0113"
status: done
parent: S-0141
owner: bytepunx
created: 2026-12-18T17:27:22Z
updated: 2026-12-18T19:46:46Z
transitions:
  - to: ready
    at: 2026-12-18T19:43:14Z
    by: agent-S-0141
  - to: in-progress
    at: 2026-12-18T19:43:14Z
    by: agent-S-0141
  - to: done
    at: 2026-12-18T19:46:46Z
    by: agent-S-0141
stream: S-0141
tags: [scripts, git, testing]
touches: [".gitattributes", scripts/install-merge-drivers.sh, scripts/merge-drivers.test.sh, scripts/install.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, docs/contributors/index.md]
after: [T-0590, T-0591]
usage:
  source: log
  seconds: 212
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 40
      output: 12278
      cache_read: 3016107
      cache_write: 45649
      cost: 1.1876
---
# T-0592 .gitattributes names the two merge drivers for the files client stories add to side by side, make install configures them, and a rebase test reproduces I-0113

## Work

Write `scripts/install-merge-drivers.sh`, POSIX `sh` under `set -eu`, which sets the two drivers in the repository's own git config, so every worktree and flai's rebase jobs on the host use them: `merge.authstar-json` runs `node scripts/merge-json.mjs %O %A %B %P` and `merge.authstar-sibling` runs `scripts/merge-sibling-additions.sh %O %A %B %P`, each with a `name`. It is idempotent. Call it from `scripts/install.sh`, before the npm installs, so `make install` sets them.

In `.gitattributes`, give `merge=authstar-json` to `clients/release-please-config.json` and `clients/.release-please-manifest.json`. Give `merge=authstar-sibling` to the documents each client story adds a section, row, or line to: `docs/operators/index.md`, `docs/developers/index.md`, `docs/contributors/index.md`, `clients/README.md`, `design/tech/tech-stack.md`, `design/system/overview.md`, and `scripts/README.md`. Name files, not globs, and name nothing under `wip/` or the folders flai writes, whose merges flai settles itself. A clone without the config falls back to git's text merge, as for an undefined driver, so CI and other clones keep working as now.

Write `scripts/merge-drivers.test.sh`, POSIX `sh` under `set -eu`: in a temporary repository with this repository's `.gitattributes` and the drivers set by `scripts/install-merge-drivers.sh`, it replays I-0113. One branch adds S-0131's `rust` package to both release-please files, a crates.io section to `docs/operators/index.md`, and a layout line to `clients/README.md`; another, from the same base, adds S-0132's `go` package, Go-module section, and line at the same places. Rebasing the second onto the first ends clean, with both sides' additions and valid JSON. A third branch that changes a line the first changed still stops on a conflict. Check too that `git merge-tree --write-tree` settles the same pair, since flai's trial merges use it, and record in the task's Notes whether it does on git 2.47.

Run the three tests from `scripts/test.sh`'s `scripts` project, and add the new scripts and `.gitattributes` to the `scripts` tier's `paths` in `system-flow.yaml`. Describe the three scripts in `scripts/README.md`. In `docs/contributors/index.md`, say what `make install` now configures, what the drivers settle and what they leave to a person, and that a clone that has not run it merges as before.

It waits for T-0590 and T-0591, whose drivers it configures and tests through a rebase. Changing `scripts/test.sh` selects every unit tier at close-out.

## Done when

- `sh scripts/merge-drivers.test.sh` passes, and so does `flai test scripts/test.sh`.
- After `scripts/install-merge-drivers.sh`, `git check-attr merge` on each named file gives its driver.

## Notes

- On git 2.47.3, `git merge-tree --write-tree` honours `.gitattributes` and the configured drivers: it settles the S-0131 and S-0132 pair clean, as `scripts/merge-drivers.test.sh` case 2 checks.
- With no driver configured the same pair still conflicts (case 4), so the test reproduces I-0113 without the fix.
- The story's agent did this task itself: its test is git commands throughout, which flai guard refuses to a task sub-agent (I-0108). The `scripts` tier's paths were written with `flai manifest set tests=...` (D-0139).
