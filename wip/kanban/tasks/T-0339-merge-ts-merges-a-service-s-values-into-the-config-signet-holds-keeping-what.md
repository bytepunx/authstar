---
id: T-0339
type: task
nature: feature
title: merge.ts merges a service's values into the config signet holds, keeping what only signet holds and tower's key generations
status: done
parent: S-0077
owner: bytepunx
created: 2026-12-04T22:52:25Z
updated: 2026-12-05T23:43:58Z
transitions:
  - to: ready
    at: 2026-12-05T23:42:21Z
    by: agent-S-0077
  - to: in-progress
    at: 2026-12-05T23:42:21Z
    by: agent-S-0077
  - to: done
    at: 2026-12-05T23:43:58Z
    by: agent-S-0077
stream: S-0077
tags: [hook]
touches: [chart/hook/src/merge.ts, chart/hook/src/merge.test.ts]
after: [T-0338]
usage:
  source: log
  seconds: 97
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 31
      output: 261
      cache_read: 2199147
      cache_write: 16737
      cost: 0.8644
---
# T-0339 merge.ts merges a service's values into the config signet holds, keeping what only signet holds and tower's key generations

## Work

Write `chart/hook/src/merge.ts`, a pure function with no I/O that takes the config signet holds and the values' config and returns the config to put, by the rule T-0338's ADR decides. Unit-test it in `chart/hook/src/merge.test.ts` with vitest. Cover at least: a key only signet holds is kept; a key the values set wins; nested objects merge key by key; a tenant tower wrote whole, absent from the values, is kept; an `_admin` application tower wrote is kept when the values lack it; a tenant's three `*KeyGenerations` arrays keep what signet holds, in its order, when the values set an older list; nothing is deleted; and an empty current config returns the values unchanged. Keep each generation array as signet holds it: tower's prune `test`s each generation at its index before it removes it.

It waits for T-0338, whose ADR decides the rule this code applies. It shares no file with T-0340.

## Done when

- `merge.ts` exports the merge, and its tests cover each case above
- `flai test chart/hook/src/merge.ts` passes

## Notes
