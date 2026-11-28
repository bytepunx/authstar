---
id: I-0048
title: "Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/"
class: defect
status: closed
count: 1
cost: 30m
first_reported: 2026-11-28T00:17:57Z
last_reported: 2026-11-28T00:17:57Z
updated: 2026-11-28T04:16:47Z
---

# I-0048 Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/

## Description
Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/

## Instances

### 2026-11-28T00:17:57Z
Story: S-0007.
S-0007's golden-path step 4c, on kluster namespace s-0007 at 8c4c211, posted a Stripe test-mode key to web's `/billing/stripe-config` form as acme's first admin (billing:manage). Web answered 502, "keep rejected this key". Keep's log shows `PATCH /tenants/acme/stripe-config` answering 500: "signet rejected stripe-config push for stripe-secret-key-acme: skipped secrets/stripe-secret-key-acme.yaml: does not match the required <namespace>/<service>[/<name>].yaml path depth". `keep/src/lib/signet-stripe-config-store.ts` builds the archive path as `secrets/${key}.yaml`, and its comment says it is never `secrets/<service>/<key>.yaml`. Tower's `tower/src/lib/signet-admin.ts` writes `secrets/${namespace}/${targetService}/${key}.yaml`, and the harness's `scripts/kluster-signet-push.mjs` writes `secrets/${ns}/${svc}/${name}.yaml`. So no tenant admin can set or rotate keep's Stripe secret key, webhook secret, or paymentFailureAttempts (ADR-0052, ADR-0103, ADR-0107) on any signet-backed install. Keep's behavior tests use an in-memory store and miss it. Not verified: whether a SyncBundle carrying one secret file replaces the rest of keep's bundle, which would also break pushing the two Stripe secrets one at a time. The fix: build the path from keep's own signet namespace and service, and push both secrets in one archive if SyncBundle replaces the tree.

## Remediation

Story S-0052 remediates this issue, created from it at 2026-11-28T01:23:13Z.
Closed 2026-11-28T04:16:47Z: Fixed by S-0052: keep's signet stripe-config store now writes secrets/<namespace>/<service>/<key>.yaml from keep's own SIGNET_NAMESPACE and SIGNET_SERVICE, the depth signetd requires, so the PATCH no longer answers 500. keep/spec/behavior/signet-stripe-config-store.spec.ts pins the path for set() and setPaymentFailureAttempts(). Golden-path step 4c sets the key through web's billing settings form again, and lib-secrets.sh no longer seeds it.
