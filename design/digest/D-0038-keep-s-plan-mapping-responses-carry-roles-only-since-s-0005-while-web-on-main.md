---
id: D-0038
title: Keep's plan-mapping responses carry roles only since S-0005, while web on main still reads grantedRoles from them
kind: decision
sources: [S-0005, T-0062, S-0008, T-0133, S-0007, T-0134]
topics: [billing, keep, web, sveltekit]
paths: [keep/src/routes/plan-mappings.ts, keep/src/actors/plan_mapping_actor.ts, web/src/lib/server/clients/keep.ts, web/src/routes/(admin)/billing/plan-mappings, web/spec/fixtures/fake-tower-server.ts]
date: 2026-11-13
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0038 Keep's plan-mapping responses carry roles only since S-0005, while web on main still reads grantedRoles from them

S-0008 closed the gap this entry first recorded, when it was accepted on 2026-11-28. Web's keep client now reads a plan mapping's roles from `roles` and falls back to `grantedRoles`. Web still writes `grantedRoles`. A follow-up story switches web's writes to `roles` and drops the fallback.

S-0005's T-0062 carried out ADR-0108's rename in keep: a plan mapping's roles are `roles`, and `grantedRoles` is tower's name for the set in effect. The narrative's Decisions record how far the rename goes:

- `plan_mapping_actor.ts` keeps a legacy read: "an event persisted before the rename carries `grantedRoles`, so it still replays."
- `routes/plan-mappings.ts` accepts `grantedRoles` on input as a deprecated alias until keep's next major release, with `roles` winning when a body sends both. Responses carry `roles` only, "as ADR-0108 says". `toResponse()` there "is the one place an output alias would go."
- The coupons' and trials' own `grantedRoles` fields stay: ADR-0108 renames only the plan mapping's field.

Until S-0008, web read `grantedRoles` from keep's plan mappings, so its plan-mapping screens read no roles from S-0005's keep. S-0008's T-0133 took on web's side of the rename, which ADR-0108 assigns to S-0008. Its narrative's Decisions: "Web reads `roles`, falling back to `grantedRoles` in the keep client, and keeps writing `grantedRoles`, which both today's keep and S-0005's keep accept. So S-0008 and S-0005 can land in either order. A follow-up after both land switches writes to `roles` and drops the fallback." The comments in `web/src/lib/server/clients/keep.ts` say the same.

The form field and the server actions under `web/src/routes/(admin)/billing/plan-mappings` still use the name `grantedRoles`. That is the write side the follow-up changes.

S-0007, accepted 2026-11-28, kept clear of the rename from both sides. Its narrative's Decisions: "Added T-0134 ... once S-0008 reported on MS-0009 that its T-0133 renames web's `PlanMapping.grantedRoles` to `roles` (ADR-0108). The e2e fake's plan mapping no longer names either field, so the second story to land does not fail its type check with no textual conflict to warn of it." So a fake or fixture that does not need a plan mapping's roles leaves both names out while the follow-up stands.

Source: S-0005 (narrative, Decisions), T-0062; S-0008 (`wip/archive/agents/S-0008.md` § Decisions), T-0133; S-0007 (`wip/archive/agents/S-0007.md` § Decisions), T-0134.
