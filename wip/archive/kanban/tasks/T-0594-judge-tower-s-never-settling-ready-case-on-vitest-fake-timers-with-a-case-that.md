---
id: T-0594
type: task
nature: remediation
title: Judge tower's never-settling /_ready case on vitest fake timers, with a case that reproduces I-0114's host load
status: done
parent: S-0142
owner: bytepunx
created: 2026-12-18T17:30:53Z
updated: 2026-12-18T20:26:56Z
transitions:
  - to: ready
    at: 2026-12-18T20:20:44Z
    by: agent-S-0142
  - to: in-progress
    at: 2026-12-18T20:20:44Z
    by: agent-S-0142
  - to: done
    at: 2026-12-18T20:26:56Z
    by: agent-S-0142
stream: S-0142
tags: [tower, tests]
touches: [tower/spec/behavior/health.spec.ts]
usage:
  source: log
  seconds: 372
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 7801
      cache_read: 2216460
      cache_write: 67783
      cost: 1.1182
---
# T-0594 Judge tower's never-settling /_ready case on vitest fake timers, with a case that reproduces I-0114's host load

## Work

In `tower/spec/behavior/health.spec.ts`, rewrite the case "GET /_ready answers 503 within its bound naming a check that never settles" so it reads no wall clock. Today it asserts `elapsed < BOUND_MS + 1000` on `Date.now()`, which host load overran in S-0132's close-out (1453 ms, I-0114).

- Build the app on real timers, then install `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })`, as `keep/spec/behavior/slow-request-log.spec.ts` does (S-0086, I-0066).
- Start `server.inject` without awaiting it. Advance by `BOUND_MS - 1` with `vi.advanceTimersByTimeAsync` and assert the response has not settled. Advance by 1 and assert 503 with `{ status: 'unavailable', failed: ['consequent'] }`.
- Restore real timers in `afterEach` before `app.close()`.
- Add a case that reproduces the cause: a sibling check busy-waits in real time, as S-0086's `/loaded` route did. Keep the wait as short as still shows it. On the real clock it would break the old assertion; on the fake clock the case passes. Say in a comment why.
- `tower/src/lib/readiness.ts` needs no change: `runBounded` bounds with `setTimeout` and measures with `Date.now()`, both faked. Change it only if the case cannot be judged otherwise, and say why in the narrative.

Waits for no task: it is the first layer.

## Done when

- The never-settling case asserts the bound on the fake clock: not settled at `BOUND_MS - 1`, 503 naming `consequent` at `BOUND_MS`.
- The reproduction case passes and its comment says what it reproduces.
- No case in `tower/spec/behavior/health.spec.ts` asserts an upper bound on real elapsed time.
- The tower tier passes at least five times in a row, two of them while another tier or a deploy runs on the host. The narrative records each run's result and the load.

## Notes
