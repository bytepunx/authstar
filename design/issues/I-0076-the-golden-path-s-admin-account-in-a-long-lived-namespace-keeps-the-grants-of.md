---
id: I-0076
title: The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed
class: defect
status: closed
count: 1
cost: 40m
first_reported: 2026-12-04T23:12:05Z
last_reported: 2026-12-04T23:12:05Z
updated: 2026-12-07T21:42:46Z
---

# I-0076 The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed

## Description
The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed

## Instances

### 2026-12-04T23:12:05Z
Story: S-0071.
S-0071, 2026-12-04: the operator's golden-path run into authstar on the chart install failed 5 steps: web's billing section (4) and chronicle's analytics:read (1). bin/S-0071/authstar-accounts.sh showed tenant acme's three active accounts in authstar held no grants at all. They predate the golden path's invite-at-login (ADR 0092), and the first-admin invite, fixed per tenant and admin, is never redeemed again. In s-0071 the account holds all 21. bin/S-0071/authstar-grant-missing.sh granted the 21 through tower's operator API (63 grants, HTTP 201 each), and the analytics step then passed. The golden path cannot repair this itself, so a long-lived namespace's results depend on how its accounts were first made.

## Remediation

Story S-0090 remediates this issue, created from it at 2026-12-05T20:09:36Z.
Closed 2026-12-07T21:42:46Z: S-0090: the golden path now grants its admin what the accepted first-admin invite holds and the account lacks, after step 2's login (ensure_admin_grants in integration/scripts/lib-admin-grants.sh, through tower's operator API). A pending invite still gets nothing, so step 6 reports I-0054. scripts/golden-path-admin-grants.test.sh, in the harness tier, reproduces the account holding none of the invite's 21 grants against a fake tower. A long-lived namespace such as authstar needs neither a teardown nor a hand repair for this any longer.
