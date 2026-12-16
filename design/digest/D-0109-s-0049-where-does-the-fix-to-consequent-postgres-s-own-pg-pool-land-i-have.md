---
id: D-0109
title: "S-0049: where does the fix to consequent-postgres's own pg pool land: I have published the patch but npm is lagging significantly, can you set up a watch for the version to show 2.1.0 then proceed…"
kind: recommendation
sources: [TH-0089]
topics: [logging, tower, node, code, all]
paths: [tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts, tower/src/server.ts, tower/package.json, tower/package-lock.json, tower/spec/integration/pg-connection-loss.integration.spec.ts, tower/TESTING.md, design/tech/tech-stack.md, design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md, design/issues/summary.md]
date: 2026-12-02
status: absorbed
absorbed_by: "design/tech/tech-stack.md#tower-keep-herald-node--event-sourced-services"
asked_again: []
cited: [S-0101, S-0111, S-0124, T-0509, TH-0202, TH-0247]
---

# D-0109 S-0049: where does the fix to consequent-postgres's own pg pool land: I have published the patch but npm is lagging significantly, can you set up a watch for the version to show 2.1.0 then proceed…

The operator, bytepunx, answered TH-0089 at 2026-12-02T17:12:42Z.

What was asked:

```text
Recommended: release consequent-postgres 2.1.0 with `initialize({ pool })` accepting a pg Pool the caller owns, and have tower pass its own single pool to it.
```

The recommendation it overruled:

```text
Recommended: option 1. Release consequent-postgres 2.1.0 with the patch below. S-0049 then bumps it and passes tower's pool. This replaces the earlier option 2 recommendation, because of D-0108: for node-flakes (S-0034, TH-0122) you chose an upstream release over an in-repo shim.

What is done on story/S-0049:

- `tower/src/lib/pg-pool.ts` adds `createPgPool`. It puts an `'error'` listener on the pool and on each client, and sets `keepAlive`, a 2 s connect timeout, and a 4 s query timeout (T-0193).
- `server.ts` builds tower's contacts pool with it (T-0282).
- `pg-connection-loss.integration.spec.ts` reproduces I-0046 with `pg_terminate_backend` against a real Postgres, and passes 4 of 4. Against a plain `pg.Pool`, the same case raises the uncaught `terminating connection due to administrator command` (T-0283).

What is left is consequent-postgres's own pool. The newest version on npm, 2.0.7, still builds `new Pool({ connectionString })` with no listener and takes no pool.

The patch is in `.flai-cache/worktrees/S-0049/bin/S-0049/consequent-postgres-pool.patch`, against arobson/consequent-postgres at v2.0.7 (0d6b652). It is 2 files in `src` and 1 spec:

- `Config.pool?: Pool`: a caller-owned pool. When it is given, `connectionString` is ignored and `close()` leaves the pool open.
- With no pool given, the pool it builds gets an `'error'` listener that warns through its own logger. So every other consumer stops crashing too.
- `spec/integration/pool.spec.ts`: 3 cases with no database. They pass. `tsc --noEmit` is clean. `src/index.ts` lints clean. The repo's eslint config does not cover spec files, its existing specs included.

Answers and what each leads to:

- **1 (recommended):** you apply the patch and publish 2.1.0. Once `npm view consequent-postgres version` answers 2.1.0, S-0049 bumps it in `tower/package.json`, passes `createPgPool`'s pool to `initialize({ pool })`, and points `/_ready`'s consequent check at it. Then it closes I-0046.
- **2:** a runtime shim in tower. It patches `pg.Pool.prototype` before consequent-postgres builds its pool. No release is needed, but it patches a library at runtime.
- **3:** S-0049 goes to review with tower's own pool fixed. I-0046 stays open, and a new story takes consequent-postgres's pool. Criterion 1 would then be only partly met.

Source: design/digest/D-0108-a-fix-that-needs-a-new-release-of-an-npm-package-the-operator-publishes-such-as.md
```

The operator's answer:

```text
I have published the patch but npm is lagging significantly, can you set up a watch for the version to show 2.1.0 then proceed with option 1?
```

Source: TH-0089.
