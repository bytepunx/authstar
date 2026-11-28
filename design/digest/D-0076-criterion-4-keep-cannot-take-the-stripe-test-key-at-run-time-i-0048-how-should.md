---
id: D-0076
title: "Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key: Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of…"
kind: answer
sources: [TH-0100]
topics: [billing, integration, shell, keep, node, portcullis, rust, web, sveltekit, code, all]
paths: [keep/src/routes/plan-mappings.ts, keep/spec/behavior/plan-mappings.spec.ts, design/adrs/README.md, portcullis/crates/authstar-middleware/src/upgrade.rs, portcullis/crates/authstar-middleware/src/lib.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/crates/authstar-middleware/tests/integration_tests.rs, portcullis/TESTING.md, web/src/lib/server/clients/keep.ts, web/spec/fixtures/fake-keep-client.ts, web/src/routes/(hosted)/_authstar/upgrade/+page.server.ts, web/src/routes/(hosted)/_authstar/upgrade/+page.svelte, web/src/routes/(hosted)/_authstar/upgrade/success/+page.svelte, web/src/routes/(hosted)/_authstar/upgrade/cancelled/+page.svelte, web/spec/behavior/hosted-upgrade.spec.ts, web/e2e/hosted-upgrade.spec.ts, web/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/README.md, docs/users/index.md, design/system/overview.md, design/stories/web/010-hosted-pages.md, design/stories/web/005-billing.md, design/stories/keep/002-stripe-webhook-handling.md, design/adrs/0112-any-signed-in-caller-of-a-tenant-may-list-its-active-plan-mappings-every-other.md, design/issues/I-0010-the-test-tier-runs-every-project-s-suite-whatever-the-paths-and-steward-s-e2e.md, design/issues/summary.md, web/playwright.config.ts, web/spec/fixtures/fake-tower-server.ts, design/issues/I-0022-recording-an-issue-grows-a-story-s-claim-to-the-generated-design-issues-summary.md, integration/config/authstar/web.yaml, integration/manifests/16-web.yaml, design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0076 Criterion 4: keep cannot take the Stripe test key at run time (I-0048). How should the golden path give it the key: Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of…

The operator, bytepunx, answered TH-0100 at 2026-11-28T01:21:41Z.

What was asked:

```text
Golden-path step 4c ran on s-0007 at 8c4c211, under flai serve's checks. Web now verifies portcullis's forwarded token in-cluster (TH-0034, A). The upgrade page, success page, and cancelled page all pass through portcullis. `STRIPE_LIVE_TEST_SECRET_KEY` reaches the run as an `sk_test_` key.
```

The answer:

```text
Recommended: A, and a story for I-0048 drafted now and pulled ahead of the rest of the backlog.

A closes criterion 4 on what S-0007 is about, the upgrade page through checkout, webhook, and role grant, without widening it into keep's stripe-config store. B is the wrong place for the fix but not a small matter: by the agent's account no tenant admin can set keep's Stripe key on any signet-backed install, which stands between epic E-0002 and loci as the first paying tenant. So I-0048 should not wait as an ordinary backlog item; `flai issue story I-0048`, planned next, with the form post put back into step 4c as one of its criteria. C leaves criterion 4 unticked for a fault that is not S-0007's, which A avoids.

For the operator alone: A makes the deploy job read `STRIPE_LIVE_TEST_SECRET_KEY` and push it into the namespace's signet bundle. Only a `sk_test_` or `rk_test_` key is taken, as the agent proposes, but the deploy job's environment on this host is yours to set, and the key must never be written to a log or a committed file.

For the operator alone: flai serve does not confirm this after orchestration.permissions.confirm_after.

Source: design/conventions/safety.md
```

Source: TH-0100.
