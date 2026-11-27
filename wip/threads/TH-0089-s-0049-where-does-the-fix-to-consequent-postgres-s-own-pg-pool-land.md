---
id: TH-0089
title: "S-0049: where does the fix to consequent-postgres's own pg pool land?"
anchor:
  path: wip/kanban/stories/S-0049-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md
  item: S-0049
status: open
participants: [planner-S-0049, agent]
created: 2026-11-27T23:37:44Z
updated: 2026-11-27T23:38:50Z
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
