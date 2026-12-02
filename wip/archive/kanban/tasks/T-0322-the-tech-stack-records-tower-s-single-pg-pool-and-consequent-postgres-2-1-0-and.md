---
id: T-0322
type: task
nature: remediation
title: The tech stack records tower's single pg pool and consequent-postgres 2.1.0, and I-0046 is closed
status: done
parent: S-0049
owner: alex
created: 2026-12-02T17:13:35Z
updated: 2026-12-02T17:19:01Z
transitions:
  - to: ready
    at: 2026-12-02T17:18:50Z
    by: agent-S-0049
  - to: in-progress
    at: 2026-12-02T17:18:51Z
    by: agent-S-0049
  - to: done
    at: 2026-12-02T17:19:01Z
    by: agent-S-0049
stream: S-0049
tags: [tower]
touches: [design/tech/tech-stack.md]
after: [T-0321]
usage:
  source: log
  seconds: 10
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 8
      output: 1783
      cache_read: 712566
      cache_write: 14682
      cost: 0.2917
---
# T-0322 The tech stack records tower's single pg pool and consequent-postgres 2.1.0, and I-0046 is closed

## Work

In `design/tech/tech-stack.md`'s Node services section, beside the `consequent-postgres` entry, record that:

- tower asks for `^2.1.0`;
- tower builds one `pg` pool with `createPgPool` (`tower/src/lib/pg-pool.ts`) and passes it to `initialize({ pool })`;
- that pool logs a dropped connection at `warn`, and its timeouts are under portcullis's resolve timeout;
- before 2.1.0, a dropped connection crashed tower (I-0046).

Bump the document's `updated`.

Then close I-0046 with `issue_close` and `commit`, its reason naming S-0049 and the fix.

Waits for T-0321: it records what T-0321 wires.

## Done when

- tech-stack.md says the above.
- I-0046 is closed, and `design/issues/summary.md` no longer lists it.

## Notes
