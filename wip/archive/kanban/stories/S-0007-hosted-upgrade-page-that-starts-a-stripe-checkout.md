---
id: S-0007
type: story
nature: feature
title: Hosted upgrade page that starts a Stripe checkout
status: done
parent: E-0002
owner: alex
created: 2026-10-21T05:13:12Z
updated: 2026-11-28T03:26:06Z
transitions:
  - to: ready
    at: 2026-11-09T20:44:48Z
    by: bytepunx
  - to: in-progress
    at: 2026-11-09T20:45:11Z
    by: agent-S-0007
  - to: ready
    at: 2026-11-13T19:46:48Z
    by: bytepunx
  - to: in-progress
    at: 2026-11-27T23:35:08Z
    by: agent-S-0007
  - to: review
    at: 2026-11-28T02:24:27Z
    by: agent-S-0007
  - to: done
    at: 2026-11-28T03:26:06Z
    by: alex
blocked:
  - from: 2026-11-09T21:40:14Z
    until: 2026-11-10T03:14:47Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T03:21:45Z
    until: 2026-11-10T03:26:41Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T03:27:41Z
    until: 2026-11-10T03:44:20Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T03:44:59Z
    until: 2026-11-10T03:45:56Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T03:46:25Z
    until: 2026-11-10T04:45:50Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T04:46:29Z
    until: 2026-11-10T04:46:46Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T04:47:10Z
    until: 2026-11-10T05:14:45Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T05:16:10Z
    until: 2026-11-10T05:24:13Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T05:25:32Z
    until: 2026-11-10T05:52:44Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-10T05:53:16Z
    until: 2026-11-13T12:32:48Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-13T12:32:50Z
    until: 2026-11-13T19:46:49Z
    reason: awaiting the operator on TH-0034
  - from: 2026-11-28T00:20:40Z
    until: 2026-11-28T00:25:22Z
    reason: awaiting the operator on TH-0100
  - from: 2026-11-28T00:27:07Z
    until: 2026-11-28T00:27:08Z
    reason: awaiting the operator on TH-0100
  - from: 2026-11-28T00:27:41Z
    until: 2026-11-28T00:37:34Z
    reason: awaiting the operator on TH-0100
  - from: 2026-11-28T00:38:18Z
    until: 2026-11-28T00:41:19Z
    reason: awaiting the operator on TH-0100
  - from: 2026-11-28T00:41:56Z
    until: 2026-11-28T01:21:42Z
    reason: awaiting the operator on TH-0100
tags: [web, keep, portcullis]
topics: [billing]
touches: [keep/src/routes/plan-mappings.ts, keep/spec/behavior/plan-mappings.spec.ts, design/adrs/README.md, portcullis/crates/authstar-middleware/src/upgrade.rs, portcullis/crates/authstar-middleware/src/lib.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/crates/authstar-middleware/tests/integration_tests.rs, portcullis/TESTING.md, web/src/lib/server/clients/keep.ts, web/spec/fixtures/fake-keep-client.ts, web/src/routes/(hosted)/_authstar/upgrade/+page.server.ts, web/src/routes/(hosted)/_authstar/upgrade/+page.svelte, web/src/routes/(hosted)/_authstar/upgrade/success/+page.svelte, web/src/routes/(hosted)/_authstar/upgrade/cancelled/+page.svelte, web/spec/behavior/hosted-upgrade.spec.ts, web/e2e/hosted-upgrade.spec.ts, web/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/README.md, docs/users/index.md, design/system/overview.md, design/stories/web/010-hosted-pages.md, design/stories/web/005-billing.md, design/stories/keep/002-stripe-webhook-handling.md, design/adrs/0112-any-signed-in-caller-of-a-tenant-may-list-its-active-plan-mappings-every-other.md, design/issues/I-0010-the-test-tier-runs-every-project-s-suite-whatever-the-paths-and-steward-s-e2e.md, design/issues/summary.md, web/playwright.config.ts, web/spec/fixtures/fake-tower-server.ts, design/issues/I-0022-recording-an-issue-grows-a-story-s-claim-to-the-generated-design-issues-summary.md, integration/config/authstar/web.yaml, integration/manifests/16-web.yaml, design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md, integration/scripts/lib-secrets.sh]
usage:
  source: log
  seconds: 10733
  priced_by: harness
  turns:
    - day: 2026-11-09
      ceremony: 2
      test_runs: 2
      hand_edits: 2
      work: 47
    - day: 2026-11-10
      ceremony: 10
      hand_edits: 3
      work: 37
    - day: 2026-11-27
      ceremony: 3
      work: 49
    - day: 2026-11-28
      ceremony: 5
      hand_edits: 2
      work: 129
  models:
    - model: claude-opus-5-5
      input: 1026
      output: 282478
      cache_read: 131771592
      cache_write: 2082026
      cost: 45.6711
    - model: claude-sonnet-5-5
      input: 34
      output: 6023
      cache_read: 825874
      cache_write: 75070
      cost: 0.3306
  strategic:
    - kind: orchestrator
      seconds: 146
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 88
          output: 617
          cache_read: 2855865
          cache_write: 435548
          cost: 3.6496
cost_of_delay:
  inputs:
    revenue_per_week: 0
    penalty_per_week: 0
    by: alex
    at: 2026-11-06T18:21:07Z
forecast:
  duration: 8h
  delivery: 2026-12-22T23:29:00Z
  basis: "Its own forecast of 8h; 2nd in the pull order with an in-progress limit of 4, behind S-0012."
  by: flai
  at: 2026-11-27T23:23:54Z
---
# S-0007 Hosted upgrade page that starts a Stripe checkout

## Goal

A user who clicks `<authstar-upgrade-button>` lands on the hosted `/_authstar/upgrade` page, picks a plan from the tenant's plan mappings, and is sent to a Stripe Checkout session keep creates; after payment the webhook grants the mapped roles and the user returns to the application. This is the first caller of keep's checkout-sessions route.

## Acceptance criteria
- [x] Web serves `/_authstar/upgrade` under `(hosted)` per ADR-0065, listing the tenant's active plan mappings with their price details
- [x] Choosing a plan calls keep's checkout-sessions route with the caller's scope and redirects to Stripe
- [x] Success and cancel return URLs land back on the application with a clear state
- [x] The integration harness's golden path exercises the page against Stripe test mode and the resulting `checkout.session.completed` webhook
- [x] `docs/users/` describes the upgrade flow

## Tasks
- T-0051 Keep lets an account of the tenant list its active plan mappings
- T-0055 Portcullis proxies /_authstar/upgrade and its pages to web behind the auth gate
- T-0057 Web's keep client creates a checkout session, and the fake does too
- T-0061 Web serves /_authstar/upgrade, sends the chosen plan to Stripe, and confirms the return
- T-0066 Golden path opens the upgrade page, starts a test-mode checkout, and delivers checkout.session.completed
- T-0071 Users' docs describe the upgrade flow, and the design says the page exists
- T-0134 Web's e2e fake plan mapping does not depend on the roles field's name

## Notes

Depends on nothing but is more useful after S-0008 gives the page price details. `web/src/widgets/upgrade-button.ts` already links to the page. `keep/src/routes/checkout-sessions.ts` exists with no caller.

### Planning

Touches. The story declared none, and `flai touches suggest S-0007` had nothing to start from. Every touch is predicted from the criteria, ADR-0065, and the code layout, and each one is a file, not a folder.

| Touch | Source | Why |
|-------|--------|-----|
| `keep/src/routes/plan-mappings.ts`, `keep/spec/behavior/plan-mappings.spec.ts` | layout | The list route requires `billing:manage`, so a plain account cannot see the plans (T-0051). |
| `design/adrs/README.md` | design | T-0051 records who may list active mappings in a new ADR. Its file name is unknown until `flai adr new` writes it. |
| `portcullis/crates/authstar-middleware/src/upgrade.rs`, `.../src/lib.rs`, `portcullis/crates/authstar-proxy/src/main.rs`, `portcullis/crates/authstar-middleware/tests/integration_tests.rs`, `portcullis/TESTING.md` | layout, design | No portcullis code reads `webUpstream`, so the page cannot be reached (ADR-0065, ADR-0066). T-0055 follows S-0006's T-0014 pattern. |
| `web/src/lib/server/clients/keep.ts`, `web/spec/fixtures/fake-keep-client.ts` | layout | The client and fake have no checkout method (T-0057). |
| `web/src/routes/(hosted)/_authstar/upgrade/` pages and specs, `web/TESTING.md` | design, layout | ADR-0065's three pages. `(hosted)` adds no URL segment. `web/TESTING.md` lists the page as missing (T-0061). |
| `integration/scripts/scenario-golden-path.sh`, `integration/scripts/provision.sh`, `integration/README.md` | layout | Criterion 4's golden path, plus a plan mapping to buy (T-0066). |
| `docs/users/index.md` | design | Criterion 5. |
| `design/system/overview.md`, `design/stories/web/010-hosted-pages.md`, `design/stories/web/005-billing.md`, `design/stories/keep/002-stripe-webhook-handling.md` | design | Each says the page is missing or deferred (T-0071). |

`keep/src/routes/checkout-sessions.ts` is left out. It is registered in `keep/src/lib/build-app.ts` and needs no change.

Tags and topic. The story delivers to web, keep, and portcullis, each with an additive change. The topic is `billing`.

After. None. The page reads `unitAmount`, `currency`, and `interval` from the plan mappings keep already returns, not from S-0008's stripe-prices route. S-0006 and S-0008 change some of the same files (portcullis's `main.rs` and `lib.rs`, web's keep client and fake, `docs/users/index.md`, `design/system/overview.md`). A trial merge judges those overlaps, so they set no order.

Forecast. 8h, up from `flai forecast`'s 1h. That 1h is `planning.default_duration`, with one done story to learn from and no touches counted. The plan has six tasks in three layers across four components, including an ADR, a Rust route, and a golden-path step against Stripe test mode. S-0008 has five tasks over two components and was given 5h. Delivery is 8h from planning time, because the story is not yet started.

Cost of delay. Not yet set. The story and E-0002 have no inputs, so `flai cod S-0007` refuses. TH-0014 asks the operator for them.

### Acceptance

Criterion 4 was verified on kluster namespace s-0007 at dcd6d6a: the golden path passed 24 checks and failed 0, with an exported `sk_test_` `STRIPE_LIVE_TEST_SECRET_KEY` (TH-0100, answer A). The deploy seeds keep's key from it until S-0052 fixes I-0048. A deploy without the key skips step 4c's Stripe checks.

`flai stream sync` reports two removals of lines main added. Both are deliberate and agreed with S-0012 on MS-0128, so accept with:

```sh
flai accept S-0007 --keep-removal integration/README.md --keep-removal integration/manifests/16-web.yaml --reason "MS-0128: S-0012's lines superseded by S-0007's web JWKS wiring"
```

- `integration/README.md`: S-0012's sentence that the golden path cannot fetch web's chronicle pages until web verifies the forwarded token. Web now verifies it; a "Not yet done" item says no step reads those pages yet.
- `integration/manifests/16-web.yaml`: the old comment's CHRONICLE_BASE_URL sentence, folded into S-0007's rewritten comment.

### Removals kept

- `integration/README.md`, kept by alex at 2026-11-28T03:26:06Z: MS-0128: S-0012's lines superseded by S-0007's web JWKS wiring
- `integration/manifests/16-web.yaml`, kept by alex at 2026-11-28T03:26:06Z: MS-0128: S-0012's lines superseded by S-0007's web JWKS wiring
