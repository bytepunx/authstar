---
id: D-0200
title: "make install now writes the merge drivers into the git config every worktree shares, the operator's to set: a story's agent installs a worktree's node_modules with scripts/install.sh's npm ci steps, not make install, and tests set the drivers in a temporary repository only"
kind: decision
sources: [S-0141, T-0592, I-0113, S-0114]
topics: [git, testing, workflow, all]
paths: [scripts/install.sh, scripts/install-merge-drivers.sh, ".gitattributes", Makefile, scripts/lib-projects.sh]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0200 make install now writes the merge drivers into the git config every worktree shares, the operator's to set: a story's agent installs a worktree's node_modules with scripts/install.sh's npm ci steps, not make install, and tests set the drivers in a temporary repository only

S-0141 (accepted 2026-12-18) remediated I-0113 with two merge drivers, `authstar-json` and `authstar-sibling`, named in `.gitattributes`. `scripts/install.sh`, which `make install` runs, now calls `scripts/install-merge-drivers.sh` first. That script sets the drivers in the repository's git config, which the main checkout, every story worktree, and flai's rebase jobs share (`scripts/README.md`, `docs/contributors/index.md` § Merge drivers).

So `make install` in a story's worktree changes more than that worktree. S-0141's narrative records under Decisions: "No sub-agent runs scripts/install-merge-drivers.sh against this repository: it writes the git config every worktree and the main checkout share, which is the operator's to set with make install; tests set drivers in a temporary repository only."

Its agent met a worktree with no `node_modules` (D-0044, I-0099) and installed without the drivers step: "I ran scripts/install.sh's npm ci and Playwright steps by hand rather than make install, which now also writes the merge drivers into the shared git config, the operator's to set."

So until the operator says otherwise, a story's agent installs a worktree's dependencies with `scripts/install.sh`'s per-project `npm ci` steps (with `check-install-scripts.sh`), and Playwright's chromium where steward or web need it. It does not run `make install`, `scripts/install.sh` whole, or `scripts/install-merge-drivers.sh` against this repository. A test of the drivers sets them in a temporary repository, as `scripts/merge-drivers.test.sh` does.

Since S-0114 (accepted 2026-12-22) a story's agent need not install at all: each test tier installs its own project with `lib-projects.sh`'s `install_project`, which runs `npm ci`, `check-install-scripts.sh`, and Playwright's chromium, but not `install-merge-drivers.sh` (`scripts/README.md`, D-0044). So the rule here stands: `make install` and `scripts/install.sh` whole are still the operator's, since they write the shared git config.

Source: S-0141 (`wip/archive/agents/S-0141.md` § Decisions), T-0592, I-0113, S-0114 (`wip/archive/agents/S-0114.md` § Decisions).
