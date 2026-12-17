---
id: T-0505
type: task
nature: remediation
title: Make the golden path's admin-grant top-up fail by name when the login's email has more than one account
status: done
parent: S-0122
owner: bytepunx
created: 2026-12-16T03:02:47Z
updated: 2026-12-17T10:39:08Z
transitions:
  - to: ready
    at: 2026-12-17T10:35:15Z
    by: agent-S-0122
  - to: in-progress
    at: 2026-12-17T10:35:42Z
    by: agent-S-0122
  - to: done
    at: 2026-12-17T10:39:08Z
    by: agent-S-0122
stream: S-0122
tags: [integration, golden-path]
touches: [integration/scripts/lib-admin-grants.sh, scripts/golden-path-admin-grants.test.sh]
usage:
  source: log
  seconds: 206
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 22
      output: 4576
      cache_read: 1618584
      cache_write: 26970
      cost: 0.6158
---
# T-0505 Make the golden path's admin-grant top-up fail by name when the login's email has more than one account

## Work

`login_account_id` in `integration/scripts/lib-admin-grants.sh` takes `accounts[0]` from `GET /accounts?email=`. When the login made a second account, it picked the old one, made 0 grants, and the run failed three checks later with 403s and a 401 that did not name the cause.

Make it return 1 when tower names more than one account for the email, saying on stderr how many and their ids, and that the login was not reconciled to the existing account (I-0092). Keep the one-account case as it is.

Add a case to `scripts/golden-path-admin-grants.test.sh`, whose fake tower answers two accounts, and check the failure and its message.

This guards against a recurrence of the cause, from any source. It is not the fix. It waits for nothing: it shares no path with T-0503 or T-0504.

## Done when

- `login_account_id` fails, naming the accounts, when the email has more than one account, and the new test case checks it.
- `flai test` passes on the changed paths.

## Notes
