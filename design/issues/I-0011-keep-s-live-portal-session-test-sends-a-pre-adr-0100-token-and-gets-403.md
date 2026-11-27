---
id: I-0011
title: Keep's live portal-session test sends a pre-ADR-0100 token and gets 403
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-11-09T07:00:50Z
last_reported: 2026-11-09T07:00:50Z
updated: 2026-11-27T23:36:40Z
---

# I-0011 Keep's live portal-session test sends a pre-ADR-0100 token and gets 403

## Description
Keep's live portal-session test sends a pre-ADR-0100 token and gets 403

## Instances

### 2026-11-09T07:00:50Z
Story: S-0008.
The live suite (`npm run test:live` in `keep/`, with a test-mode key) ran for the first time in S-0008 and passed 11 of 12 tests. `createPortalSession -- real Billing Portal session (ADR 0090)` failed: `expected 403 to be 201`. The test mints its token with `t.headers({ organizationId, permissions: ['organization:manage'] })`. Since ADR 0100, the route is gated by `requireOrganizationAccess` in `keep/src/lib/permissions.ts`, which looks for an `organizationMemberships` entry for the organization holding `billingAdmin` or `billingViewer`. The test's token has none, so keep answers 403. S-0008 changed neither the route nor the test. The test has gone stale because the opt-in live suite is in no tier and had never been run since then.

The live suite also skips silently when `STRIPE_LIVE_TEST_SECRET_KEY` is set in the shell but not exported. That cost the operator one run that skipped all 12 tests.

## Remediation
Closed 2026-11-27T23:36:40Z: S-0005's T-0084 fixed it on main (f2d78e26, keep/spec/live/stripe-live.spec.ts): the portal-session live case now sends the organization membership requireOrganizationAccess checks, and all 13 live tests pass (D-0027).
