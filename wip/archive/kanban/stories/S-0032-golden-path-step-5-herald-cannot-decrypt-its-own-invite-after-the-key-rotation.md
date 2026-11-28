---
id: S-0032
type: story
nature: remediation
title: "Golden path step 5: herald cannot decrypt its own invite after the key rotation (OAEP decoding error), intermittently"
status: done
owner: bytepunx
created: 2026-11-14T17:29:38Z
updated: 2026-11-28T21:45:26Z
transitions:
  - to: ready
    at: 2026-11-28T04:09:52Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:10:06Z
    by: agent-S-0032
  - to: review
    at: 2026-11-28T05:09:18Z
    by: agent-S-0032
  - to: done
    at: 2026-11-28T21:45:26Z
    by: alex
tags: [integration, tower]
topics: [integration, kluster, signet, herald, tower, testing]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh, integration/README.md, tower/src/lib/herald-payload-crypto.ts, tower/spec/behavior/herald-payload-crypto.spec.ts, tower/src/server.ts, design/issues/I-0027-golden-path-step-5-herald-cannot-decrypt-its-own-invite-after-the-key-rotation.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3564
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 2
      work: 59
  models:
    - model: claude-opus-5-5
      input: 168
      output: 28906
      cache_read: 12349373
      cache_write: 225110
      cost: 4.7808
  strategic:
    - kind: planner
      seconds: 43
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 27
          output: 5849
          cache_read: 1430272
          cache_write: 32578
          cost: 0.7987
    - kind: orchestrator
      seconds: 74
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 44
          output: 323
          cache_read: 1354342
          cache_write: 202796
          cost: 1.7096
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-11-14T17:29:38Z
  value: 75
  by: planner-S-0032
  at: 2026-11-27T23:39:52Z
forecast:
  duration: 1h30m
  delivery: 2026-12-04T05:41:00Z
  basis: "Its own forecast of 1h30m; 2nd in the pull order with an in-progress limit of 4, behind S-0029."
  by: flai
  at: 2026-11-28T03:26:06Z
finalized:
  by: alex
  at: 2026-11-28T04:09:42Z
---
# S-0032 Golden path step 5: herald cannot decrypt its own invite after the key rotation (OAEP decoding error), intermittently

## Goal

This story remediates [I-0027](../../../design/issues/I-0027-golden-path-step-5-herald-cannot-decrypt-its-own-invite-after-the-key-rotation.md), "Golden path step 5: herald cannot decrypt its own invite after the key rotation (OAEP decoding error), intermittently". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0027 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0027 is closed with `flai issue close I-0027 --reason` saying what fixed it

## Tasks
- T-0197 Golden path step 5 requires herald's and tower's restarts after the key rotation instead of going on without them
- T-0199 Tower's ephemeral herald payload key takes version 0, which no herald generation holds
- T-0200 Verify step 5 on a fresh s-0032 deploy and reruns, then close I-0027

## Notes

Cost of delay inputs set by flai from I-0027. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-14T10:26:37Z, 0.3 days before this story; under one cycle counts as one).

### Planning

Proposed cause, from the code and I-0027's instances. This is the planner's reading, and the story's agent confirms it in T-0200:

- Tower reads herald's payload public key once at boot and never reloads it (`tower/src/server.ts` lines 68-81 and 168, `tower/src/lib/build-app.ts` line 114). Until the rotation's signet push reaches it, tower holds an ephemeral key at version 1 (`tower/src/lib/herald-payload-crypto.ts` line 37).
- Herald's first generation is also version 1 (`herald/src/lib/payload-crypto.ts`), and the envelope names its key only by `keyVersion`. So an invite tower encrypts before it restarts is decrypted with the wrong version-1 private key, which gives `oaep decoding error`.
- Step 5 waits for tower's restart (S-0039, D-0060), but `wait_for_signet_restart` goes on when no restart begins within its 45s settle window (`integration/scripts/lib.sh` lines 96-98). In the S-0038 instance, tower took its lock at 08:50:38Z, after the invite at 08:50:33Z.

Proposed fix:

- T-0197 makes step 5 require both restarts, since every rotation changes both bundles.
- T-0199 moves tower's ephemeral key to version 0, so a stale send fails as `no payload key generation 0` instead of an OAEP error.
- T-0200 verifies the fix on a fresh deploy and closes I-0027.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `integration/scripts/lib.sh` | layout: `wait_for_signet_restart` (T-0197) |
| `integration/scripts/scenario-golden-path.sh` | design: D-0060 and the issue name step 5 (T-0197) |
| `integration/README.md` | design: D-0060's restart-wait section (T-0197) |
| `tower/src/lib/herald-payload-crypto.ts` | layout: the ephemeral key (T-0199) |
| `tower/spec/behavior/herald-payload-crypto.spec.ts` | layout: its spec, the reproducing test (T-0199) |
| `tower/src/server.ts` | layout: the fallback's log line (T-0199) |
| I-0027's file and `design/issues/summary.md` | criteria: `flai issue close` writes them (T-0200) |

`flai touches suggest` listed no co-change above 10%, so none was added. The story declared no touches before, and it keeps no folder touch.

Figures:

- The forecast is 1h30m, up from `flai forecast`'s 58m. The extra 30m covers T-0200's kluster deploy and three checks runs, each of which can wait up to 2m for restarts.
- The cost of delay is 75 USD a week, as `flai cod` works it out from the inputs. The inputs count one occurrence, but I-0027 now records four between 2026-11-14 and 2026-11-18. The inputs are the operator's, so they stand, and the plan's thread raises the question.

The story has no `after`.
