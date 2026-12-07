---
id: D-0110
title: "Tower ends its one pg pool itself, once, at shutdown: consequent-postgres 2.1.0's close() leaves a caller-owned pool open, so tower calls no pgAdapters.close()"
kind: decision
sources: [S-0049, T-0321, I-0046]
topics: [tower, node, code]
paths: [tower/src/server.ts, tower/src/lib/pg-pool.ts]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: [T-0427, TH-0178]
---

# D-0110 Tower ends its one pg pool itself, once, at shutdown: consequent-postgres 2.1.0's close() leaves a caller-owned pool open, so tower calls no pgAdapters.close()

Since S-0049, tower builds one `pg` pool with `createPgPool` (`tower/src/lib/pg-pool.ts`) and hands it to consequent-postgres 2.1.0 through `initialize({ pool })`. The contact store uses the same pool (`design/tech/tech-stack.md`).

consequent-postgres 2.1.0 treats a pool it is given as the caller's: its `close()` leaves that pool open. So tower's shutdown ends the pool itself, once, and no longer calls `pgAdapters.close()`.

S-0049's narrative records under Decisions: "T-0321 removed pgAdapters.close() from tower's shutdown: consequent-postgres 2.1.0 leaves a caller's pool open, so tower ends its one pool once."

So a change to tower's shutdown ends the shared pool in one place, and does not add consequent-postgres's `close()` back as the way to close it.

Source: S-0049 (`wip/archive/agents/S-0049.md` § Decisions), T-0321, I-0046.
