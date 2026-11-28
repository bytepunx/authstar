---
id: D-0076
title: "Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key: Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of…"
kind: answer
sources: [TH-0100, S-0007, I-0048, S-0052, T-0227]
topics: [billing, integration, shell, keep, signet, kluster, secrets, all]
paths: [integration/scripts/lib-secrets.sh, integration/scripts/scenario-golden-path.sh, keep/src/lib/signet-stripe-config-store.ts, design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0076 Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key: Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of…

While I-0048 was open, the golden path gave keep the Stripe test key through the deploy, not through web's Stripe-config form. S-0052 fixed I-0048 and was accepted on 2026-11-28: step 4c sets the key through web's billing-settings form again, and `integration/scripts/lib-secrets.sh` no longer seeds it (D-0084). The workaround below is the history; a story on main after S-0052 uses the form.

S-0007's golden-path step 4c posted the key to web's `/billing/stripe-config` form, which calls keep's `PATCH /tenants/acme/stripe-config`. Keep answered 500. `keep/src/lib/signet-stripe-config-store.ts` pushed `secrets/stripe-secret-key-acme.yaml`, without the `<namespace>/<service>/` depth that signet requires and that tower and the harness use (I-0048, recorded on S-0007's branch). So no tenant admin could set keep's Stripe key on any signet-backed install.

S-0007's agent asked on TH-0100 how to close criterion 4, with three options:

- A: the deploy seeds keep's key, and I-0048 becomes its own story.
- B: S-0007 fixes keep's store itself.
- C: step 4c skips the Stripe half.

The orchestrator recommended "A, and a story for I-0048 drafted now and pulled ahead of the rest of the backlog", because B widens S-0007 into keep's stripe-config feature and C leaves the criterion unticked for a fault that is not S-0007's. The I-0048 story puts the form post back into step 4c as one of its criteria. The operator, bytepunx, confirmed the recommendation at 2026-11-28T01:21:41Z.

How A worked: `integration/scripts/lib-secrets.sh` used the exported `STRIPE_LIVE_TEST_SECRET_KEY` for `keep/stripe-secret-key-acme` only when the key had an `sk_test_` or `rk_test_` prefix, and kept the placeholder otherwise. Step 4c then went straight to the plan mapping, checkout, webhook, and role grant. The key lives in the environment of flai serve's deploy and checks jobs on the operator's host. The operator sets that environment. The key must never be written to a log or a committed file.

S-0007 acted on A in T-0066, and was accepted on 2026-11-28. Its narrative's Decisions: "The deploy seeds keep's Stripe test key through `integration/scripts/lib-secrets.sh`, taking only an exported `sk_test_`/`rk_test_` `STRIPE_LIVE_TEST_SECRET_KEY`. The key is never written to the checkout or the namespace's state. Step 4c no longer posts web's billing-settings form." Its agent checked that the key appears in no checks log, kluster log, or kluster state once s-0007's checks passed.

S-0052, the I-0048 story, then restored the form post in T-0227. I-0048's recorded fix: "Golden-path step 4c sets the key through web's billing settings form again, and lib-secrets.sh no longer seeds it." The key still comes from the same exported `STRIPE_LIVE_TEST_SECRET_KEY` in the jobs' environment. After the post, step 4c waits for keep's signet-coordinated restart with the settle window (D-0060).

Source: TH-0100, S-0007, I-0048, S-0052, T-0227.
