---
id: D-0048
title: "A story namespace deployed before S-0017's portcullis fix must be torn down and redeployed: its first-admin invite was never redeemed, so golden-path step 6 answers 403 missing analytics:read"
kind: decision
sources: [S-0006, S-0017, S-0022, TH-0064, S-0048, I-0054, TH-0139, S-0071, I-0076]
topics: [kluster, integration, portcullis, tower, all]
paths: [integration/scripts/scenario-golden-path.sh, integration/README.md, tower/src/routes/identities.ts, tower/src/routes/provisioning.ts]
date: 2026-11-14
status: active
absorbed_by: ""
asked_again: []
cited: [S-0010, S-0022, S-0090, TH-0064, TH-0154]
---

# D-0048 A story namespace deployed before S-0017's portcullis fix must be torn down and redeployed: its first-admin invite was never redeemed, so golden-path step 6 answers 403 missing analytics:read

S-0017 fixed portcullis so it sends tower the login's email, which lets the golden path redeem the tenant's first-admin invite (D-0042). A story namespace whose account was created before that fix keeps the unredeemed invite, so its admin never gets the roles the invite grants, however often it is deployed again.

S-0006 met this on `s-0006` after S-0017 landed. Its narrative's Decisions: "Tore down and redeployed `s-0006` before the passing run: its account predated S-0017's portcullis fix, so its first-admin invite was never redeemed and step 6 answered 403 missing analytics:read."

S-0022 met it on `s-0022` on 2026-11-18. That namespace's admin account was made on 2026-11-14, in runs where the login hit tower's restart window (D-0056), so its invite was never redeemed either. Its fourth checks run passed steps 1 to 5 and failed step 6 with the same 403. Its narrative's Decisions: "Tore down s-0022 rather than redeploy in place: its admin account was made on 2026-11-14 before an invite was redeemed, so step 6's 403 missing analytics:read would repeat on every redeploy (D-0048)." It deployed fresh after the operator's answer on TH-0064, and its checks passed.

So when golden-path step 6 answers 403 for a missing `analytics:read`, ask flai serve for a teardown and then a deploy (`kluster_teardown`, `kluster_deploy`, D-0026), not a redeploy alone. That holds for a namespace first deployed before S-0017's acceptance (2026-11-14), and for any namespace whose first login failed before the invite was redeemed. The stories in progress across that date, S-0007, S-0008, and S-0010 among them, may have such a namespace.

A first login that fails partway leaves the same state by another road (I-0054, open). Tower's `redeemInvite` in `tower/src/routes/identities.ts` accepts the invite first, then grants its roles and permissions in a separate step. It returns early for any invite no longer pending. So when the grants fail, as on s-0048 when the shared Postgres refused tower (I-0046, D-0073), the invite is spent with no grants, and no later login redeems it. The next run in that namespace logged in and then got 403 at web's billing settings, at the plan-mapping form, and at chronicle's report ("missing required permission: analytics:read"). S-0048's narrative records under Decisions: "Tore s-0048 down rather than redeploy in place: run 1 left its first-admin invite spent with no grants (I-0054), so no in-place run can pass the golden path's billing and analytics steps." So a namespace whose first login hit a 500 in `POST /identities/resolve` needs a teardown and a fresh deploy too, until I-0054 is fixed.

The default namespace `authstar` met it on TH-0139 (I-0076, open). Its `acme` admin accounts are long-lived, and all three held no grants at all, so S-0071's golden path there failed web's billing section, the plan mapping, the upgrade page, checkout, and "missing required permission: analytics:read". The first-admin invite is fixed per tenant and admin, so a later run finds it redeemed and the account keeps what its first login got; tower's comment in `tower/src/routes/provisioning.ts` describes the gap. A story's agent cannot tear down `authstar`, so the operator ran a repair script from S-0071's worktree that added each missing grant through tower's operator API, as the invite does: 63 grants, 21 per account, each answered 201. The same account in `s-0071` held all 21. So in `authstar`, repair the grants through tower's operator API, with the operator's leave, rather than tear the namespace down.

Source: S-0006, S-0017, S-0022, TH-0064, S-0048, I-0054, TH-0139 (S-0071), I-0076.
