---
id: D-0096
title: Keep's stripe-config set() pushes the secret key and the webhook secret as two entries of one archive in one SyncBundle, so one PATCH changes keep's bundle once and keep restarts once (I-0050, fixed by S-0063)
kind: cause
sources: [I-0050, S-0063, T-0267]
topics: [keep, signet, secrets, billing, integration, node]
paths: [keep/src/lib/signet-stripe-config-store.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts, keep/TESTING.md, design/issues/I-0050-keep-s-stripe-config-set-pushes-the-secret-key-and-the-webhook-secret-as-two.md]
date: 2026-11-28
status: absorbed
absorbed_by: "design/stories/keep/006-self-service-config-and-activity.md#getpatch-tenantstenantslugstripe-config"
asked_again: []
cited: []
---

# D-0096 Keep's stripe-config set() pushes the secret key and the webhook secret as two entries of one archive in one SyncBundle, so one PATCH changes keep's bundle once and keep restarts once (I-0050, fixed by S-0063)

Keep restarts on every change to its signet bundle. Until S-0063, `keep/src/lib/signet-stripe-config-store.ts` `set()` awaited one SyncBundle for the Stripe secret key, then a second for the webhook secret, so one `PATCH /tenants/{tenantSlug}/stripe-config` changed keep's bundle twice. I-0050, found reviewing S-0052, gives the harm: "If keep's restart-on-bundle-change sees the first change before the second push lands, the request is cut with only the secret key stored; otherwise the second change can start a second restart minutes after the first, which Kubernetes backs off (I-0041)." Golden-path step 4c waits for one restart only.

I-0050's recorded fix: "keep's stripe-config set() now sends the secret key and the webhook secret as two entries of one archive in one SyncBundle, so one PATCH changes keep's bundle once. keep/spec/behavior/signet-stripe-config-store.spec.ts pins one syncBundle call holding both paths for set(), and its case fails against the old store." `keep/TESTING.md` describes the push.

So a write that stores more than one secret for one request puts them in one archive and one SyncBundle, each at the full path D-0084 names. A SyncBundle adds or updates its files and leaves the bundle's other secrets alone, so one push need not carry them all. S-0063 closed I-0050 on the behavior spec, without a live run, as D-0072 describes: golden-path step 4c against a real signetd was left to its review deploy.

Source: I-0050, S-0063, T-0267.
