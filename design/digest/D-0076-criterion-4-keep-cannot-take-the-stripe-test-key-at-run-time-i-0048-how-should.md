---
id: D-0076
title: "Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key: Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of…"
kind: answer
sources: [TH-0100, S-0007]
topics: [billing, integration, shell, keep, signet, kluster, secrets, all]
paths: [integration/scripts/lib-secrets.sh, integration/scripts/scenario-golden-path.sh, keep/src/lib/signet-stripe-config-store.ts, design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0076 Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key: Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of…

Until I-0048 is fixed, the golden path gives keep the Stripe test key through the deploy, not through web's Stripe-config form. A story that needs keep's Stripe key in a kluster namespace does the same.

S-0007's golden-path step 4c posted the key to web's `/billing/stripe-config` form, which calls keep's `PATCH /tenants/acme/stripe-config`. Keep answered 500. `keep/src/lib/signet-stripe-config-store.ts` pushes `secrets/stripe-secret-key-acme.yaml`, without the `<namespace>/<service>/` depth that signet requires and that tower and the harness use (I-0048, recorded on S-0007's branch). So no tenant admin can set keep's Stripe key on any signet-backed install.

S-0007's agent asked on TH-0100 how to close criterion 4, with three options:

- A: the deploy seeds keep's key, and I-0048 becomes its own story.
- B: S-0007 fixes keep's store itself.
- C: step 4c skips the Stripe half.

The orchestrator recommended "A, and a story for I-0048 drafted now and pulled ahead of the rest of the backlog", because B widens S-0007 into keep's stripe-config feature and C leaves the criterion unticked for a fault that is not S-0007's. The I-0048 story puts the form post back into step 4c as one of its criteria. The operator, bytepunx, confirmed the recommendation at 2026-11-28T01:21:41Z.

How A works: `integration/scripts/lib-secrets.sh` uses the exported `STRIPE_LIVE_TEST_SECRET_KEY` for `keep/stripe-secret-key-acme` only when the key has an `sk_test_` or `rk_test_` prefix, and keeps the placeholder otherwise. Step 4c then goes straight to the plan mapping, checkout, webhook, and role grant. The key lives in the environment of flai serve's deploy and checks jobs on the operator's host. The operator sets that environment. The key must never be written to a log or a committed file.

Source: TH-0100, S-0007.
