---
id: I-0076
title: The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed
class: defect
status: open
count: 1
cost: 40m
first_reported: 2026-12-04T23:12:05Z
last_reported: 2026-12-04T23:12:05Z
updated: 2026-12-05T20:09:36Z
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
