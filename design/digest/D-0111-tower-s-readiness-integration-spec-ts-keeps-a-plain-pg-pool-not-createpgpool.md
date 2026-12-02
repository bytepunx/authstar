---
id: D-0111
title: "Tower's readiness.integration.spec.ts keeps a plain pg Pool, not createPgPool: the pool's 4 s query timeout would cut short the stall of more than 5 s it reproduces"
kind: decision
sources: [S-0049, T-0321, I-0051]
topics: [tower, node, testing]
paths: [tower/spec/integration/readiness.integration.spec.ts, tower/src/lib/pg-pool.ts]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0111 Tower's readiness.integration.spec.ts keeps a plain pg Pool, not createPgPool: the pool's 4 s query timeout would cut short the stall of more than 5 s it reproduces

`tower/spec/integration/readiness.integration.spec.ts` reproduces I-0051's stall: it holds an `ACCESS EXCLUSIVE` lock on `identity_search`, and `POST /identities/resolve` must still be unanswered after 5 s (`tower/TESTING.md`).

`createPgPool`, tower's pool since S-0049, sets a 4 s query timeout. A query on it fails before the 5 s the spec waits for, so the stall would not reproduce. The spec therefore builds a plain `pg` `Pool`.

S-0049's narrative records under Decisions: "readiness.integration.spec.ts keeps a plain Pool, because createPgPool's 4 s query timeout would cut short the >5 s stall it reproduces (I-0051)."

So a change that moves tower's specs onto `createPgPool` leaves this spec's pool plain.

Source: S-0049 (`wip/archive/agents/S-0049.md` § Decisions), T-0321, I-0051.
