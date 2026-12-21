---
id: T-0465
type: task
nature: improvement
title: lib-projects.sh holds one per-project npm install step, which install.sh calls and which installs again when the lockfile changed
status: done
parent: S-0114
owner: bytepunx
created: 2026-12-10T20:40:05Z
updated: 2026-12-18T21:15:49Z
transitions:
  - to: ready
    at: 2026-12-18T21:15:28Z
    by: agent-S-0114
  - to: in-progress
    at: 2026-12-18T21:15:28Z
    by: agent-S-0114
  - to: done
    at: 2026-12-18T21:15:49Z
    by: agent-S-0114
stream: S-0114
tags: [scripts, testing]
touches: [scripts/lib-projects.sh, scripts/install.sh]
usage:
  source: log
  seconds: 21
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 871
      cache_read: 255612
      cache_write: 10718
      cost: 0.1543
---
# T-0465 lib-projects.sh holds one per-project npm install step, which install.sh calls and which installs again when the lockfile changed

## Work

Move `scripts/install.sh`'s per-project npm steps into `scripts/lib-projects.sh`, so `make install` and the test tiers install a project the same way (I-0099, D-0044):

- A function that installs one npm project: `npm ci --no-audit --no-fund` in it, `scripts/check-install-scripts.sh` on it, and `npx playwright install chromium` when the project is in `PLAYWRIGHT_PROJECTS`. After a passing install it records the lockfile it installed from inside `node_modules`, such as a copy of `package-lock.json` or its checksum.
- A function that ensures one project is installed: it runs the install when the project has no `node_modules`, or when the record exists and differs from the project's `package-lock.json`. A `node_modules` with no record, as CI's own `npm ci` leaves, is trusted as it is. It prints why it installs, such as "chart/hook has no node_modules; installing from its lockfile".
- `scripts/install.sh` calls the install function for each project in `NODE_PROJECTS`, in place of its own loops; its cargo steps stay as they are.

Keep both POSIX `sh` under `set -eu`, as `lib-projects.sh` is sourced by `test.sh` and `integration.sh`. Name the functions as you see fit; the later tasks call them.

## Done when

- [ ] `scripts/lib-projects.sh` has the install and ensure functions as described, and `scripts/install.sh` uses the install one
- [ ] `make install` in a worktree with no `node_modules` installs every npm project and writes each record
- [ ] shellcheck passes on both files

## Notes

Drafted by planner-S-0114. The record of the installed lockfile is the planner's proposal for the stale install D-0044 records (S-0064); drop it, and say why in the narrative's Decisions, if it costs more than it saves.
