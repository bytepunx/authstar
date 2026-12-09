---
id: T-0421
type: task
nature: improvement
title: The overview's Service identity row says how each service's signet bundle-read channel gets a current SVID
status: done
parent: S-0099
owner: bytepunx
created: 2026-12-07T01:35:53Z
updated: 2026-12-09T00:00:24Z
transitions:
  - to: ready
    at: 2026-12-09T00:00:07Z
    by: agent-S-0099
  - to: in-progress
    at: 2026-12-09T00:00:07Z
    by: agent-S-0099
  - to: done
    at: 2026-12-09T00:00:24Z
    by: agent-S-0099
stream: S-0099
tags: [signet, docs]
touches: [design/system/overview.md]
after: [T-0417, T-0418, T-0419, T-0420]
usage:
  source: log
  seconds: 17
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 1361
      cache_read: 705591
      cache_write: 10868
      cost: 0.2516
---
# T-0421 The overview's Service identity row says how each service's signet bundle-read channel gets a current SVID

## Work

The "Service identity" row under Cross-cutting in `design/system/overview.md` says SPIRE issues SVIDs. It does not say how a client holds one. Add what this story found and changed:

- Tower, keep, herald, and chronicle dial signet afresh for each `waitForRestart` watch and lock stream, through `src/lib/signet-restart-client.ts`. That is because `@bytepunx/signet-client` 0.9.0's `dialWorkload` holds the SVID it fetched at dial time.
- Portcullis needs no change. The Rust `signet-client` 0.6.0's `dial_workload` backs its channel with a `spiffe::X509Source` that rotates the SVID in the background.
- Web, steward, and lookout close their dial after the startup fetch and hold no channel.

Link the four services' `TESTING.md` entries rather than restating them. If S-0091 is accepted first, its signet-write sentence is in the row already: add this next to it.

This task waits for T-0417, T-0418, T-0419, and T-0420 because it documents their change. If one of them finds a different fix, the row must say so.

## Done when

- [ ] the "Service identity" row says how each service's bundle-read channel gets a current SVID, portcullis included
- [ ] `design/system/overview.md`'s `updated` is bumped
- [ ] `flai check --strict` and the markdown lint pass on it

## Notes

Drafted by planner-S-0099. No ADR. As with S-0091, this changes how a client is held, not ADR-0004's or ADR-0117's decision.
