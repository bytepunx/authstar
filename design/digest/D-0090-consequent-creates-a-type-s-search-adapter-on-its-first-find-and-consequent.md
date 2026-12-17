---
id: D-0090
title: "consequent creates a type's search adapter on its first find(), and consequent-postgres's runs DDL there: tower runs find('identity') before it listens, so no request after a restart waits on that DDL"
kind: cause
sources: [S-0053, I-0051, T-0229, S-0101, T-0435, I-0079]
topics: [tower, keep, node, code, kluster, postgres]
paths: [tower/src/server.ts, tower/spec/integration/readiness.integration.spec.ts, keep/src/server.ts, keep/src/lib/boot-consequent.ts, keep/spec/integration/boot-warm-pg-loss.integration.spec.ts]
date: 2026-11-28
status: absorbed
absorbed_by: "design/tech/tech-stack.md#tower-keep-herald-node--event-sourced-services"
asked_again: []
cited: []
---

# D-0090 consequent creates a type's search adapter on its first find(), and consequent-postgres's runs DDL there: tower runs find('identity') before it listens, so no request after a restart waits on that DDL

The first `find()` of an actor type in a consequent process creates that type's search adapter. consequent-postgres's search adapter runs `CREATE TABLE/INDEX IF NOT EXISTS` and `CREATE OR REPLACE FUNCTION` for the type's search table. So the first `POST /identities/resolve` after every tower restart ran DDL for `identity_search` and waited on whatever lock it met in the shared Postgres. That was the cause of I-0051's stall (D-0085).

S-0053's narrative records under Decisions: "T-0229's sub-agent found that the plan's premise, that nothing on tower's request path initializes lazily, is wrong: consequent creates a type's search adapter on its first find() (consequent/dist/search.js getAdapter, which also does not cache the pending promise), and consequent-postgres's searchAdapter runs CREATE TABLE/INDEX IF NOT EXISTS and CREATE OR REPLACE FUNCTION for identity_search (consequent-postgres/dist/search.js)." The agent verified both and kept "a find('identity') before app.listen" in `tower/src/server.ts` as part of the fix.

Actor and event adapters are lazy too, but cache their pending promise, so S-0053 left them unwarmed. A service that searches another actor type on a latency-bound request path, such as keep or herald, meets the same first-call DDL unless it warms that type before it listens.

`tower/spec/integration/readiness.integration.spec.ts` reproduces the stall with a held lock. I-0051 was closed on S-0053 after three golden-path checks runs at abfe48f passed the login.

Keep met it too, and worse. S-0101's planner assumed keep needed no boot retry; its narrative records under Decisions that T-0429's checks proved otherwise: "at 6c66f33 keep's first request after its signet restart failed the planMapping search store's DDL on the 4 s query bound, and consequent cached the failed adapter, so every later plan-mapping POST failed 500." So with `createPgPool`'s query timeout a lazy store's DDL can fail rather than stall, and the failure sticks until the process restarts. S-0101's T-0435 ported tower's warm-up and herald's retry (I-0057): `keep/src/lib/boot-consequent.ts` creates every actor type's stores before the port opens, retrying with a fresh consequent, and `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` reproduces the failure. A new actor type in keep belongs in that warm-up.

S-0101 gave keep's one-shot jobs (`sync-pricing`, `report-tenant-scope`) no boot retry: "they serve no requests, and a failed run exits non-zero for its CronJob to run again."

Source: S-0053 (`wip/archive/agents/S-0053.md` § Decisions), T-0229, I-0051 § Remediation, S-0101 (`wip/archive/agents/S-0101.md` § Decisions), T-0435, I-0079.
