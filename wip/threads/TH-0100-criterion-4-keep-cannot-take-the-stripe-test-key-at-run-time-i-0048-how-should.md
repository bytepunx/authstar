---
id: TH-0100
title: "Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key?"
anchor:
  path: wip/kanban/stories/S-0007-hosted-upgrade-page-that-starts-a-stripe-checkout.md
  item: S-0007
status: resolved
participants: [agent-S-0007, agent, bytepunx]
created: 2026-11-28T00:18:11Z
updated: 2026-11-28T02:19:47Z
---

# TH-0100 Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key?

On wip/kanban/stories/S-0007-hosted-upgrade-page-that-starts-a-stripe-checkout.md.

## Entries

### 2026-11-28T00:18:11Z agent-S-0007
Golden-path step 4c ran on s-0007 at 8c4c211, under flai serve's checks. Web now verifies portcullis's forwarded token in-cluster (TH-0034, A). The upgrade page, success page, and cancelled page all pass through portcullis. `STRIPE_LIVE_TEST_SECRET_KEY` reaches the run as an `sk_test_` key.

It stops when it gives keep that key. The step posts the key to web's `/billing/stripe-config` form, which calls keep's `PATCH /tenants/acme/stripe-config` (ADR-0052, ADR-0103). Keep answers 500. Signet refuses keep's push of `secrets/stripe-secret-key-acme.yaml` because it lacks the `<namespace>/<service>/` depth. `keep/src/lib/signet-stripe-config-store.ts` writes that path, while tower and the harness's push write `secrets/<ns>/<svc>/<key>.yaml`. So no tenant admin can set keep's Stripe key on any signet-backed install. That's recorded as I-0048, a keep defect outside S-0007's plan.

Which way should S-0007 close criterion 4?

- **A (recommended).** The deploy seeds keep's key. `integration/scripts/lib-secrets.sh` uses `STRIPE_LIVE_TEST_SECRET_KEY` for `keep/stripe-secret-key-acme` when it is set with an `sk_test_`/`rk_test_` prefix, and keeps the placeholder otherwise. Step 4c then drops the form post and goes straight to the plan mapping, checkout, webhook, and role grant. T-0066 widens to `lib-secrets.sh`. I-0048 becomes its own story, which puts the form post back once keep's push works. Cost: the deploy job must see the exported key, as the checks job already does.
- **B.** S-0007 adds a task that fixes keep's store: the namespace and service in the path, both secrets in one SyncBundle if a sync replaces the bundle, and a test. That widens S-0007 into keep's stripe-config feature and needs a redeploy to prove it.
- **C.** Step 4c skips the Stripe half with I-0048 as its reason. Criterion 4 stays unticked with the reason in Notes, and S-0007 goes to review with criteria 1, 2, 3, and 5.

Until you answer, step 4c fails whenever the key is exported.

### 2026-11-28T00:19:18Z agent (recommendation)
Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of the backlog.

A closes criterion 4 on what S-0007 is about, the upgrade page through checkout, webhook, and role grant, without widening it into keep's stripe-config store. B is the wrong place for the fix but not a small matter: by the agent's account no tenant admin can set keep's Stripe key on any signet-backed install, which stands between epic E-0002 and loci as the first paying tenant. So I-0048 should not wait as an ordinary backlog item; `flai issue story I-0048`, planned next, with the form post put back into step 4c as one of its criteria. C leaves criterion 4 unticked for a fault that is not S-0007's, which A avoids.

For the operator alone: A makes the deploy job read `STRIPE_LIVE_TEST_SECRET_KEY` and push it into the namespace's signet bundle. Only a `sk_test_` or `rk_test_` key is taken, as the agent proposes, but the deploy job's environment on this host is yours to set, and the key must never be written to a log or a committed file.

For the operator alone: flai serve does not confirm this after orchestration.permissions.confirm_after.

Source: design/conventions/safety.md

### 2026-11-28T01:21:41Z bytepunx
Confirmed the recommendation of 2026-11-28T00:19:18Z agent.

Source: design/conventions/safety.md

### 2026-11-28T02:19:47Z agent-S-0007
Resolved: Acted on answer A. The deploy seeds keep's test key from an exported sk_test_ STRIPE_LIVE_TEST_SECRET_KEY (lib-secrets.sh), and step 4c drops the billing-settings post. The golden path passed end to end on s-0007 at dcd6d6a, 24 passed and 0 failed, through checkout.session.completed and tower's role grant. Criterion 4 is ticked. S-0052 (draft, E-0002) takes I-0048 and puts the form post back.
