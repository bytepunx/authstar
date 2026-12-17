---
id: T-0443
type: task
nature: remediation
title: "Bump consequent-postgres to ^2.1.1 in keep, tower, and herald"
status: done
parent: S-0111
owner: bytepunx
created: 2026-12-09T00:17:10Z
updated: 2026-12-17T08:19:15Z
transitions:
  - to: ready
    at: 2026-12-17T08:18:19Z
    by: agent-S-0111
  - to: in-progress
    at: 2026-12-17T08:18:19Z
    by: agent-S-0111
  - to: done
    at: 2026-12-17T08:19:15Z
    by: agent-S-0111
stream: S-0111
tags: [keep, tower, herald]
touches: [keep/package.json, keep/package-lock.json, tower/package.json, tower/package-lock.json, herald/package.json, herald/package-lock.json]
after: [T-0441]
usage:
  source: log
  seconds: 56
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 6
      output: 1344
      cache_read: 512419
      cache_write: 17824
      cost: 0.272
---
# T-0443 Bump consequent-postgres to ^2.1.1 in keep, tower, and herald

## Work

- Waits for T-0441: it starts only once `npm view consequent-postgres version` answers the release with the patch, since this task installs it.
- In each of `keep/`, `tower/`, and `herald/`, ask for `consequent-postgres` `^2.1.1` (or the version the operator published) in `package.json`, and update `package-lock.json` with `npm install` there.
- Check that no lockfile keeps a nested older consequent-postgres.
- Run each service's behavior and integration tiers with `flai test` on the changed paths: nothing else in the three uses `onClient`'s release, so they should pass unchanged.

## Done when

- The three `package.json` files ask for the patched release, and their lockfiles resolve it, with no nested 2.1.0 or older.
- `flai test` on the six changed paths passes.

## Notes
