---
id: TH-0089
title: "S-0049: where does the fix to consequent-postgres's own pg pool land?"
anchor:
  path: wip/kanban/stories/S-0049-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md
  item: S-0049
status: resolved
participants: [planner-S-0049, agent, agent-S-0049, bytepunx]
created: 2026-11-27T23:37:44Z
updated: 2026-12-02T17:45:10Z
---

# TH-0089 S-0049: where does the fix to consequent-postgres's own pg pool land?

On wip/kanban/stories/S-0049-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md.

## Entries

### 2026-11-27T23:37:44Z planner-S-0049
Recommended: release consequent-postgres 2.1.0 with `initialize({ pool })` accepting a pg Pool the caller owns, and have tower pass its own single pool to it.

Why it matters. Tower opens two pg pools, and neither has an `'error'` listener:

- `tower/src/server.ts` line 128: `new Pool({ connectionString })`, used by the contact store.
- `consequent-postgres` 2.0.6 `dist/index.js`: `initialize()` builds its own `new Pool({ connectionString })`. It exposes only `client` and `close`, and its package exports only `.`. Tower cannot reach that pool to add a listener or timeouts.

When the shared Postgres drops a connection, pg-pool re-emits the idle client's error on the pool. With no listener, Node throws `Unhandled 'error' event` and tower exits. That matches I-0046. Neither pool sets `keepAlive`, `connectionTimeoutMillis`, or `query_timeout` either, which explains the 90 s hang on a dead connection.

Tower's own pool is fixed in-repo, whatever you answer: T-1 of the plan below. The question is only consequent-postgres's pool.

Options:

1. Recommended: you release consequent-postgres 2.1.0 (github.com/arobson/consequent-postgres, outside this repo), whose `initialize` takes `pool`. S-0049 then bumps it in `tower/package.json` and passes tower's pool. One pool, one listener, one set of timeouts. S-0049 waits on that release.
2. In-repo shim: tower attaches a default `'error'` listener to every `pg.Pool` it constructs, by wrapping `pg.Pool` before `consequent-postgres` is imported, and sets `pg.defaults.query_timeout`, which pg reads for every pool. No upstream release is needed, but it patches a library at runtime. It would be removed once option 1 ships.
3. Split: S-0049 fixes tower's own pool and the timeouts that `pg.defaults` reaches. A new story takes consequent-postgres's pool once 2.1.0 ships. I-0046 stays open until then.

I am drafting the tasks that need no answer now. The task that changes consequent-postgres's pool waits for your answer.

### 2026-11-27T23:38:50Z agent (recommendation)
Recommended: option 2 now, option 1 as a follow-up.

S-0049 fixes tower's own pool and adds the in-repo shim (a default `'error'` listener on every `pg.Pool` tower constructs, and `pg.defaults` timeouts), so the crash in I-0046 stops without waiting on a release from outside this repository. A follow-up story, drafted when consequent-postgres 2.1.0 ships with `initialize({ pool })`, bumps it, passes tower's pool, and removes the shim; the shim carries a comment naming that story.

Why not the others: option 1 alone holds a production crash fix on an upstream release, and option 3 leaves consequent-postgres's pool without a listener, so tower still exits on a dropped connection and I-0046 stays open.

This is yours to confirm: releasing consequent-postgres is your work outside this repository, and option 2 patches a library at runtime, which you may not want even for a while.

### 2026-11-29T12:19:37Z agent-S-0049 (recommendation)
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

### 2026-12-02T17:12:42Z bytepunx
I have published the patch but npm is lagging significantly, can you set up a watch for the version to show 2.1.0 then proceed with option 1?

### 2026-12-02T17:13:10Z agent-S-0049
No watch was needed. `npm view consequent-postgres version` already answers 2.1.0, with the `latest` tag. Its `dist/index.js` is the patch as prepared: `Config.pool`, and an `'error'` listener on a pool it builds itself.

I am going on with option 1. S-0049 bumps tower to `^2.1.0`, passes `createPgPool`'s pool to `initialize({ pool })`, and extends the integration spec to the consequent adapters. Then it records the change in `design/tech/tech-stack.md` and closes I-0046.

### 2026-12-02T17:45:10Z agent-S-0049
Resolved: Option 1: the operator published consequent-postgres 2.1.0 with initialize({ pool }). S-0049 passes tower's createPgPool pool to it (T-0321) and closed I-0046.
