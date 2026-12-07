---
id: T-0368
type: task
nature: remediation
title: The golden path grants its admin what the accepted first-admin invite holds and the account lacks, after step 2's login
status: done
parent: S-0090
owner: bytepunx
created: 2026-12-05T20:13:35Z
updated: 2026-12-07T21:40:09Z
transitions:
  - to: ready
    at: 2026-12-07T21:37:00Z
    by: agent-S-0090
  - to: in-progress
    at: 2026-12-07T21:37:00Z
    by: agent-S-0090
  - to: done
    at: 2026-12-07T21:40:09Z
    by: agent-S-0090
stream: S-0090
tags: [integration]
touches: [integration/scripts/lib-admin-grants.sh, integration/scripts/scenario-golden-path.sh, integration/README.md]
usage:
  source: log
  seconds: 189
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 5545
      cache_read: 3339263
      cache_write: 35050
      cost: 1.0306
---
# T-0368 The golden path grants its admin what the accepted first-admin invite holds and the account lacks, after step 2's login

## Work

I-0076: in a long-lived namespace the first-admin invite, fixed per tenant and admin, was accepted by an earlier login, so `redeemInvite` in `tower/src/routes/identities.ts` grants nothing on a later login, and an account made before ADR 0092 never got the 21 `FULL_TENANT_PERMISSIONS`. Step 2's comment in `integration/scripts/scenario-golden-path.sh` says so.

Write the helper in a new file, `integration/scripts/lib-admin-grants.sh`, so that a test can source it without running the scenario. Keep it out of `lib.sh`, which the deploy shares.

- `ensure_admin_grants` takes the invite token step 2 computes and the login's account. It reads the invite with `GET /operator/tenants/<slug>/invites/<token>` and the account with `GET /operator/tenants/<slug>/accounts/<id>`, through the operator tree, as `tower_operator` does.
- Only when the invite is `accepted`, it posts each permission and role the invite carries and the account lacks: `POST .../accounts/<id>/permissions` and `.../roles`. It logs each grant, and how many it made.
- A `pending` invite gets nothing. That is this login's own redemption failing (I-0054), which step 6 must still report.
- A grant tower refuses fails the step with tower's status and body.

Source it from the scenario. After step 2's login passes, find the login's account through tower's operator API, by the bootstrap contact step 2 reads or by `DEX_LOGIN`, and call it before step 2b. Rewrite step 2's comment, the one ending "the account keeps what it granted", to say what the run does now. In `integration/README.md`, say the same in the golden-path section, where it says step 2 grants `analytics:read`, and list the new file under `integration/scripts/`.

## Done when

- [ ] `integration/scripts/lib-admin-grants.sh` holds `ensure_admin_grants`, and the scenario calls it after step 2's login.
- [ ] Against an accepted invite it grants only what the account lacks; against a pending one it grants nothing.
- [ ] Step 2's comment and `integration/README.md` describe the top-up.
- [ ] `shellcheck` passes on both scripts.

## Notes
