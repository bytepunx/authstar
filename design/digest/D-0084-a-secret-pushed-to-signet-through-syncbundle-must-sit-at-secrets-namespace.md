---
id: D-0084
title: "A secret pushed to signet through SyncBundle must sit at secrets/<namespace>/<service>/<key>.yaml: signetd takes the bundle from the path and refuses any other depth, so keep's store derives it from SIGNET_NAMESPACE and SIGNET_SERVICE (I-0048, fixed by S-0052)"
kind: cause
sources: [I-0048, S-0052, T-0226, I-0050, S-0063]
topics: [signet, keep, secrets, billing, integration, node]
paths: [keep/src/lib/signet-stripe-config-store.ts, keep/src/server.ts, keep/src/sync-pricing.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts, tower/src/routes/provisioning.ts, scripts/kluster-signet-push.mjs, design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0084 A secret pushed to signet through SyncBundle must sit at secrets/<namespace>/<service>/<key>.yaml: signetd takes the bundle from the path and refuses any other depth, so keep's store derives it from SIGNET_NAMESPACE and SIGNET_SERVICE (I-0048, fixed by S-0052)

Keep's `PATCH /tenants/{tenantSlug}/stripe-config` answered 500 on every signet-backed install, so no tenant admin could set keep's Stripe key (I-0048). `keep/src/lib/signet-stripe-config-store.ts` pushed `secrets/<key>.yaml`. signetd's `ParseSecretPath` takes the bundle a secret belongs to from the archive path, not from the caller's SPIFFE identity, and refuses any other depth: "does not match the required <namespace>/<service>[/<name>].yaml path depth". It reports that only in `response.errors`, not as a failed call.

I-0048's recorded fix: "keep's signet stripe-config store now writes secrets/<namespace>/<service>/<key>.yaml from keep's own SIGNET_NAMESPACE and SIGNET_SERVICE, the depth signetd requires, so the PATCH no longer answers 500. keep/spec/behavior/signet-stripe-config-store.spec.ts pins the path for set() and setPaymentFailureAttempts()." Tower's `buildSecretArchive` and `scripts/kluster-signet-push.mjs` already wrote that depth.

From S-0052's narrative under Decisions:

- T-0226 also changed `keep/src/sync-pricing.ts`, the store's second caller, which failed to build without the new namespace and service options. Any new caller of the store passes keep's bootstrap coordinates too.
- "One-file SyncBundle pushes stay": a SyncBundle carrying one secret file adds or updates that file and leaves the bundle's other secrets as they are. Tower's provisioning pushes portcullis's three keys as separate one-file SyncBundles and portcullis keeps all of them. signet-client's docs call only the config path of SyncBundle a full-document replace. The store's header comment records the evidence.

S-0063 later changed keep's `set()` to push its two secrets in one archive and one SyncBundle, so one PATCH changes keep's bundle once (I-0050, D-0096). Each entry still sits at the full path this entry names.

So code that writes a signet secret builds the full three-part path, and checks `response.errors` rather than trusting a call that did not throw. D-0036 says how bundles are pushed in the harness. D-0076 is the operator's answer that held the golden path's workaround until this fix.

Source: I-0048, S-0052, T-0226, I-0050, S-0063.
