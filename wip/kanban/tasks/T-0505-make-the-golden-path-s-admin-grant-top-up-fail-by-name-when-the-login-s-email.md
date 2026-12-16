---
id: T-0505
type: task
nature: remediation
title: Make the golden path's admin-grant top-up fail by name when the login's email has more than one account
status: backlog
parent: S-0122
owner: bytepunx
created: 2026-12-16T03:02:47Z
updated: 2026-12-16T03:02:47Z
transitions: []
stream: S-0122
tags: [integration, golden-path]
touches: [integration/scripts/lib-admin-grants.sh, scripts/golden-path-admin-grants.test.sh]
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
