---
id: D-0158
title: "When golden-path step 4c fails because keep's PATCH /tenants/{slug}/stripe-config answers 400 and keep logs no Stripe error, the cause is keep's Stripe key probe (I-0085), outside the story: record an instance and redeploy at the same head"
kind: cause
sources: [S-0097, TH-0184, I-0085]
topics: [kluster, keep, integration, testing, billing]
paths: [integration/scripts/scenario-golden-path.sh, keep/src/lib/stripe-client.ts, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0158 When golden-path step 4c fails because keep's PATCH /tenants/{slug}/stripe-config answers 400 and keep logs no Stripe error, the cause is keep's Stripe key probe (I-0085), outside the story: record an instance and redeploy at the same head

S-0097's first kluster checks, at 9378404, failed four checks, all in golden-path step 4c, and all following from the first: keep's `PATCH /tenants/acme/stripe-config` answered 400 after 2026 ms, so web's billing settings, the plan mapping, the upgrade page's plan, and the checkout failed after it. A 400 there means keep's `balance.retrieve()` probe against Stripe failed. S-0097 changed only a tower spec that no image runs.

S-0097's agent ruled out the obvious causes on TH-0184: "Keep's pod reaches api.stripe.com: an unauthenticated fetch from it got 401. S-0088 (23:01) and S-0092 (23:06) passed the same step with the same host key." What it could not tell is which Stripe error it was: `validateApiKey` in `keep/src/lib/stripe-client.ts` "catches every error from balance.retrieve() and returns false, logging nothing" (I-0085). It recorded I-0085 and asked flai serve to deploy again at the same head, without changing its branch. Its narrative's Decisions: "TH-0184: no branch change. Golden-path step 4c failed because keep's Stripe key probe failed. The cause is outside S-0097 ... Recorded I-0085 because keep logs nothing about the Stripe error, then redeployed at the same head."

So a story that does not touch keep's Stripe client or the golden path records an instance on I-0085 when step 4c fails this way, and asks for the deploy and checks again. Before rerunning in place, read D-0159: a namespace whose golden path already reached step 6b fails its next run for another reason. I-0085 recommends that keep log the Stripe error's type, code, and statusCode at warn, and answer 502 rather than 400 when Stripe did not answer 401. S-0105 was made from it at S-0097's acceptance. Once that lands, keep's log names the Stripe error. The host's Stripe test key is the one the golden path already uses (D-0076). This entry names no value.

Source: S-0097 (`wip/archive/agents/S-0097.md` § Decisions), TH-0184, I-0085.
