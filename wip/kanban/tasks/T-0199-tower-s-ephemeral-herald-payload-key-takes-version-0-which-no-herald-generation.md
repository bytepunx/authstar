---
id: T-0199
type: task
nature: remediation
title: Tower's ephemeral herald payload key takes version 0, which no herald generation holds
status: done
parent: S-0032
owner: bytepunx
created: 2026-11-27T23:38:35Z
updated: 2026-11-28T04:12:51Z
transitions:
  - to: ready
    at: 2026-11-28T04:10:54Z
    by: agent-S-0032
  - to: in-progress
    at: 2026-11-28T04:10:54Z
    by: agent-S-0032
  - to: done
    at: 2026-11-28T04:12:51Z
    by: agent-S-0032
stream: S-0032
tags: [tower]
touches: [tower/src/lib/herald-payload-crypto.ts, tower/spec/behavior/herald-payload-crypto.spec.ts, tower/src/server.ts]
usage:
  source: log
  seconds: 117
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 28
      output: 300
      cache_read: 1667303
      cache_write: 27679
      cost: 0.6531
---
# T-0199 Tower's ephemeral herald payload key takes version 0, which no herald generation holds

## Work

This task waits for no other task. It shares no path with the integration task, so the two run together.

Tower falls back to `createEphemeralHeraldKey()` when its bundle has no `heraldPayloadPublicKey` (`tower/src/server.ts` lines 68-81, `tower/src/lib/herald-payload-crypto.ts` line 37). That key defaults to version 1. Herald's own first generation is also version 1 (`herald/src/lib/payload-crypto.ts`, `rotate()` from 0). The envelope identifies its key only by `keyVersion`. So herald decrypts tower's ephemeral envelope with a different version-1 private key and fails with `oaep decoding error`, a message that hides the cause, as in I-0027.

- Default the ephemeral key's version to 0. Herald starts its versions at 1 and never holds a version 0, so herald's send worker reports `no payload key generation 0` instead of an OAEP error.
- Keep `heraldKeyFromPem` and the signet-sourced key as they are.
- In `tower/src/server.ts`, name version 0 in the fallback's log line, so an operator can match herald's failure to it.
- In `tower/spec/behavior/herald-payload-crypto.spec.ts`, reproduce the collision first. An envelope from an ephemeral key, decrypted with another key pair's private key, fails with an OAEP error. Then assert that the ephemeral key's envelope carries `keyVersion` 0. Adjust any tower spec that relied on version 1.

## Done when

- `createEphemeralHeraldKey()` returns version 0, and an envelope encrypted with it carries `keyVersion: 0`.
- The spec reproduces the OAEP error from a mismatched key, and passes.
- `flai test` passes on tower's changed paths.

## Notes
