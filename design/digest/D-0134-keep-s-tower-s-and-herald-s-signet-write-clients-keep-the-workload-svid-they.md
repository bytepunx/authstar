---
id: D-0134
title: "Keep's, tower's, and herald's signet write clients keep the workload SVID they fetched at startup, so in a pod older than that certificate a Stripe-config push or key rotation fails with bad certificate: restart them before the golden path (I-0077)"
kind: cause
sources: [TH-0139, I-0077, S-0071, S-0091]
topics: [kluster, signet, keep, tower, herald, integration, node, code, all]
paths: [keep/src/lib/signet-stripe-config-store.ts, tower/src/lib/signet-admin.ts, herald/src/lib/signet-admin.ts, integration/scripts/scenario-golden-path.sh, design/system/overview.md]
date: 2026-12-05
status: absorbed
absorbed_by: "design/system/overview.md#cross-cutting"
asked_again: []
cited: [S-0091]
---

# D-0134 Keep's, tower's, and herald's signet write clients keep the workload SVID they fetched at startup, so in a pod older than that certificate a Stripe-config push or key rotation fails with bad certificate: restart them before the golden path (I-0077)

Keep opened its signet write connection once, at startup (`keep/src/lib/signet-stripe-config-store.ts`), and authenticated with its short-lived SPIFFE certificate. `@bytepunx/signet-client` 0.9.0 fetches that certificate once per dial and never renews it, so once it expired every new push was refused. Tower's signet-admin client (`tower/src/lib/signet-admin.ts`) and herald's (`herald/src/lib/signet-admin.ts`) were built the same way.

S-0071 met it on TH-0139 in the long-lived default namespace `authstar`. Keep's log showed `14 UNAVAILABLE ... ssl/tls alert bad certificate` when web's Stripe settings form saved the key, and web answered 502 "keep rejected this key". After keep and tower were restarted, herald's key rotation failed the same way with "unable to verify the first certificate". A story's own namespace never showed it, because every deploy restarts the services.

Fixed by S-0091 (accepted 2026-12-07), which closed I-0077: "keep's Stripe-config store, tower's signet admin, and herald's signet admin no longer dial dialWorkloadGitOps once at startup. Each signet GitOps write dials its own connection, presenting an SVID fetched at that moment, and closes it when the write ends." S-0091's narrative records the shape: "each write dials dialWorkloadGitOps, does its RPCs, and closes the connection in a finally ... Factories keep their async signature and options, so server.ts callers do not change." Each service's `spec/behavior` spec reproduces an expired first connection.

So since S-0091 a namespace whose pods outlive their certificate no longer needs keep, tower, and herald restarted before the golden path. The bundle-read clients still dial once at startup; that is S-0099's. `design/system/overview.md` § Cross-cutting now states the per-write dial.

Source: TH-0139 (S-0071), I-0077, S-0091 (`wip/archive/agents/S-0091.md` § Decisions).
