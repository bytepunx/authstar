---
id: D-0090
title: "consequent creates a type's search adapter on its first find(), and consequent-postgres's runs DDL there: tower runs find('identity') before it listens, so no request after a restart waits on that DDL"
kind: cause
sources: [S-0053, I-0051, T-0229]
topics: [tower, node, code, kluster]
paths: [tower/src/server.ts, tower/spec/integration/readiness.integration.spec.ts]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0090 consequent creates a type's search adapter on its first find(), and consequent-postgres's runs DDL there: tower runs find('identity') before it listens, so no request after a restart waits on that DDL

The first `find()` of an actor type in a consequent process creates that type's search adapter. consequent-postgres's search adapter runs `CREATE TABLE/INDEX IF NOT EXISTS` and `CREATE OR REPLACE FUNCTION` for the type's search table. So the first `POST /identities/resolve` after every tower restart ran DDL for `identity_search` and waited on whatever lock it met in the shared Postgres. That was the cause of I-0051's stall (D-0085).

S-0053's narrative records under Decisions: "T-0229's sub-agent found that the plan's premise, that nothing on tower's request path initializes lazily, is wrong: consequent creates a type's search adapter on its first find() (consequent/dist/search.js getAdapter, which also does not cache the pending promise), and consequent-postgres's searchAdapter runs CREATE TABLE/INDEX IF NOT EXISTS and CREATE OR REPLACE FUNCTION for identity_search (consequent-postgres/dist/search.js)." The agent verified both and kept "a find('identity') before app.listen" in `tower/src/server.ts` as part of the fix.

Actor and event adapters are lazy too, but cache their pending promise, so S-0053 left them unwarmed. A service that searches another actor type on a latency-bound request path, such as keep or herald, meets the same first-call DDL unless it warms that type before it listens.

`tower/spec/integration/readiness.integration.spec.ts` reproduces the stall with a held lock. I-0051 was closed on S-0053 after three golden-path checks runs at abfe48f passed the login.

Source: S-0053 (`wip/archive/agents/S-0053.md` § Decisions), T-0229, I-0051 § Remediation.
