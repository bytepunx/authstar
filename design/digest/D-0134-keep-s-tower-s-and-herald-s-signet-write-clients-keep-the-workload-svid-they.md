---
id: D-0134
title: "Keep's, tower's, and herald's signet write clients keep the workload SVID they fetched at startup, so in a pod older than that certificate a Stripe-config push or key rotation fails with bad certificate: restart them before the golden path (I-0077)"
kind: cause
sources: [TH-0139, I-0077, S-0071]
topics: [kluster, signet, keep, tower, herald, integration, all]
paths: [keep/src/lib/signet-stripe-config-store.ts, tower/src/lib/signet-admin.ts, integration/scripts/scenario-golden-path.sh]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: [S-0091]
---

# D-0134 Keep's, tower's, and herald's signet write clients keep the workload SVID they fetched at startup, so in a pod older than that certificate a Stripe-config push or key rotation fails with bad certificate: restart them before the golden path (I-0077)

Keep opens its signet write connection once, at startup (`keep/src/lib/signet-stripe-config-store.ts`), and authenticates with its short-lived SPIFFE certificate. `@bytepunx/signet-client` 0.9.0 fetches that certificate once and never renews it, so once it expires every new push is refused. Tower's signet-admin client (`tower/src/lib/signet-admin.ts`) and herald's write client are built the same way.

S-0071 met it on TH-0139 in the long-lived default namespace `authstar`. Keep's log showed `14 UNAVAILABLE ... ssl/tls alert bad certificate` when web's Stripe settings form saved the key, and web answered 502 "keep rejected this key". The plan mapping, upgrade page, and checkout steps then failed because keep never got the key. After keep and tower were restarted, herald's key rotation failed the same way with "unable to verify the first certificate", since herald had not been restarted. A story's own namespace never shows it, because every deploy restarts the services, so the step always meets a fresh certificate.

So when the golden path fails these steps in a namespace whose keep, tower, or herald pod has run longer than its certificate, the cause is I-0077, outside the story: restart them (`kubectl rollout restart deploy/keep deploy/tower deploy/herald`) or redeploy, then run the golden path again. The fix in the services' code waits for a story of its own.

Source: TH-0139 (S-0071), I-0077.
