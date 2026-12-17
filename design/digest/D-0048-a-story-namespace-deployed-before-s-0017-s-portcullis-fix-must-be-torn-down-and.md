---
id: D-0048
title: "A story namespace deployed before S-0017's portcullis fix must be torn down and redeployed: its first-admin invite was never redeemed, so golden-path step 6 answers 403 missing analytics:read"
kind: decision
sources: [S-0006, S-0017, S-0022, TH-0064, S-0048, I-0054, TH-0139, S-0071, I-0076, S-0090]
topics: [kluster, integration, portcullis, tower, all]
paths: [integration/scripts/scenario-golden-path.sh, integration/README.md, tower/src/routes/identities.ts, tower/src/routes/provisioning.ts, integration/scripts/lib-admin-grants.sh, scripts/golden-path-admin-grants.test.sh]
date: 2026-11-14
status: active
absorbed_by: ""
asked_again: []
cited: [S-0010, S-0022, S-0090, S-0102, S-0112, TH-0064, TH-0154, TH-0246]
---

# D-0048 A story namespace deployed before S-0017's portcullis fix must be torn down and redeployed: its first-admin invite was never redeemed, so golden-path step 6 answers 403 missing analytics:read

S-0017 fixed portcullis so it sends tower the login's email, which lets the golden path redeem the tenant's first-admin invite (D-0042). A story namespace whose account was created before that fix keeps the unredeemed invite, so its admin never gets the roles the invite grants, however often it is deployed again.

S-0006 met this on `s-0006` after S-0017 landed. Its narrative's Decisions: "Tore down and redeployed `s-0006` before the passing run: its account predated S-0017's portcullis fix, so its first-admin invite was never redeemed and step 6 answered 403 missing analytics:read."

S-0022 met it on `s-0022` on 2026-11-18. That namespace's admin account was made on 2026-11-14, in runs where the login hit tower's restart window (D-0056), so its invite was never redeemed either. Its fourth checks run passed steps 1 to 5 and failed step 6 with the same 403. Its narrative's Decisions: "Tore down s-0022 rather than redeploy in place: its admin account was made on 2026-11-14 before an invite was redeemed, so step 6's 403 missing analytics:read would repeat on every redeploy (D-0048)." It deployed fresh after the operator's answer on TH-0064, and its checks passed.

So when golden-path step 6 answers 403 for a missing `analytics:read` and the first-admin invite is still pending, ask flai serve for a teardown and then a deploy (`kluster_teardown`, `kluster_deploy`, D-0026), not a redeploy alone. That holds for a namespace first deployed before S-0017's acceptance (2026-11-14), and for any namespace whose first login failed before the invite was redeemed.

A first login that fails partway leaves the same state by another road (I-0054, open). Tower's `redeemInvite` in `tower/src/routes/identities.ts` accepts the invite first, then grants its roles and permissions in a separate step. It returns early for any invite no longer pending. So when the grants fail, as on s-0048 when the shared Postgres refused tower (I-0046, D-0073), the invite is spent with no grants, and no later login redeems it. S-0048's narrative records under Decisions: "Tore s-0048 down rather than redeploy in place: run 1 left its first-admin invite spent with no grants (I-0054), so no in-place run can pass the golden path's billing and analytics steps." Since S-0090 the golden path's top-up (below) repairs a spent invite's missing grants too.

The default namespace `authstar` met it on TH-0139 (I-0076). Its `acme` admin accounts are long-lived, and all three held no grants at all, so S-0071's golden path there failed web's billing and analytics steps. The first-admin invite is fixed per tenant and admin, so a later run finds it redeemed and the account keeps what its first login got. The operator then repaired the 63 grants by hand through tower's operator API.

S-0090 (accepted 2026-12-07) fixed I-0076 in the harness, not in tower, since ADR-0092 keeps an invite single-redemption. After step 2's login, `ensure_admin_grants` in `integration/scripts/lib-admin-grants.sh` reads the accepted first-admin invite and the account by `DEX_LOGIN`, and grants through tower's operator API each role and permission the invite holds and the account lacks. I-0076's close reason: "A pending invite still gets nothing, so step 6 reports I-0054. ... A long-lived namespace such as authstar needs neither a teardown nor a hand repair for this any longer." A story namespace cannot reach the grantless state, so `scripts/golden-path-admin-grants.test.sh`, in the scripts tier, reproduces it against a fake tower; on `s-0090` the top-up logged 0 grants, as a fresh namespace's should.

So, since S-0090: an accepted invite with missing grants needs nothing; only a still-pending invite needs the teardown above.

Source: S-0006, S-0017, S-0022, TH-0064, S-0048, I-0054, TH-0139 (S-0071), I-0076, S-0090 (`wip/archive/agents/S-0090.md` § Decisions).
