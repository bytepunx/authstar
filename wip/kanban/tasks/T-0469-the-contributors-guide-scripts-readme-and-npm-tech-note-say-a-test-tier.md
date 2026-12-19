---
id: T-0469
type: task
nature: improvement
title: The contributors guide, scripts README, and npm tech note say a test tier installs a project's dependencies itself
status: done
parent: S-0114
owner: bytepunx
created: 2026-12-10T20:40:23Z
updated: 2026-12-18T21:17:49Z
transitions:
  - to: ready
    at: 2026-12-18T21:16:14Z
    by: agent-S-0114
  - to: in-progress
    at: 2026-12-18T21:16:14Z
    by: agent-S-0114
  - to: done
    at: 2026-12-18T21:17:49Z
    by: agent-S-0114
stream: S-0114
tags: [docs, scripts]
touches: [scripts/README.md, docs/contributors/index.md, design/tech/npm.md]
after: [T-0466]
usage:
  source: log
  seconds: 95
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 2340
      cache_read: 649283
      cache_write: 16549
      cost: 0.3091
---
# T-0469 The contributors guide, scripts README, and npm tech note say a test tier installs a project's dependencies itself

## Work

Say what T-0465 and T-0466 changed where a reader learns how to run the tests:

- `docs/contributors/index.md`: the paragraph under the `make install` table that says "Each project needs its `node_modules`" now says `flai test` and the close-out install a project with none, or with a changed lockfile, and `make install` installs them all up front.
- `scripts/README.md`: the rows for `install.sh`, `test.sh`, and `integration.sh`, and a row for `ensure-node-modules.test.sh`, kept in the table's order.
- `design/tech/npm.md`: where it says projects install with `npm ci` from `scripts/install.sh`, add that the test tiers run the same step, so `check-install-scripts.sh` guards them too. Bump its `updated`.

This task waits for T-0466 because it documents the behaviour T-0466 ships. It runs alongside T-0467; they share no path.

## Done when

- [ ] the three files say the tiers install a missing or stale project, and no longer tell a reader to run `make install` before `flai test`
- [ ] `design/tech/npm.md`'s and `docs/contributors/index.md`'s `updated` are bumped
- [ ] the markdown lint passes on them

## Notes

Drafted by planner-S-0114.
