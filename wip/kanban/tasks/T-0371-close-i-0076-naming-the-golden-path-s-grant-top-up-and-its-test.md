---
id: T-0371
type: task
nature: remediation
title: Close I-0076, naming the golden path's grant top-up and its test
status: done
parent: S-0090
owner: bytepunx
created: 2026-12-05T20:13:48Z
updated: 2026-12-07T21:42:48Z
transitions:
  - to: ready
    at: 2026-12-07T21:42:39Z
    by: agent-S-0090
  - to: in-progress
    at: 2026-12-07T21:42:40Z
    by: agent-S-0090
  - to: done
    at: 2026-12-07T21:42:48Z
    by: agent-S-0090
stream: S-0090
tags: [integration]
touches: [design/issues/I-0076-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md, design/issues/summary.md]
after: [T-0370]
usage:
  source: log
  seconds: 8
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 8
      output: 38
      cache_read: 460728
      cache_write: 4552
      cost: 0.1819
---
# T-0371 Close I-0076, naming the golden path's grant top-up and its test

## Work

Waits for T-0370: the reason names the test T-0370 writes, and closes the issue only once that test passes.

Run `flai issue close I-0076 --reason "<reason>"`. Say that the golden path now grants its admin what the accepted first-admin invite holds and the account lacks (`ensure_admin_grants` in `integration/scripts/lib-admin-grants.sh`), and that `scripts/golden-path-admin-grants.test.sh` reproduces the account with no grants. Say too that a long-lived namespace needs neither a teardown nor a hand repair for this any longer.

## Done when

- [ ] I-0076 is closed with that reason, and `design/issues/summary.md` no longer lists it open.
- [ ] `flai check --strict` is clean.

## Notes
