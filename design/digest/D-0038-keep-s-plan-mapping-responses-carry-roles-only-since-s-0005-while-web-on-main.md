---
id: D-0038
title: Keep's plan-mapping responses carry roles only since S-0005, while web on main still reads grantedRoles from them
kind: decision
sources: [S-0005, T-0062, S-0008, T-0133, S-0007, T-0134]
topics: [billing, keep, web, sveltekit]
paths: [keep/src/routes/plan-mappings.ts, keep/src/actors/plan_mapping_actor.ts, web/src/lib/server/clients/keep.ts, web/src/routes/(admin)/billing/plan-mappings, web/spec/fixtures/fake-tower-server.ts]
date: 2026-11-13
status: compacted
absorbed_by: ""
asked_again: []
cited: []
---

# D-0038 Keep's plan-mapping responses carry roles only since S-0005, while web on main still reads grantedRoles from them
