---
id: TH-0091
title: "Plan for S-0032: require the rotation's restarts in step 5, and give tower's ephemeral key version 0"
anchor:
  path: wip/kanban/stories/S-0032-golden-path-step-5-herald-cannot-decrypt-its-own-invite-after-the-key-rotation.md
  item: S-0032
status: resolved
participants: [planner-S-0032, agent, alex]
created: 2026-11-27T23:40:04Z
updated: 2026-11-28T21:45:26Z
---

# TH-0091 Plan for S-0032: require the rotation's restarts in step 5, and give tower's ephemeral key version 0

On wip/kanban/stories/S-0032-golden-path-step-5-herald-cannot-decrypt-its-own-invite-after-the-key-rotation.md.

## Entries

### 2026-11-27T23:40:04Z planner-S-0032
The plan has three tasks in two layers. The cause it proposes comes from the code and from I-0027's four instances. It is written in the story's Notes under Planning.

## Cause

- Tower reads herald's payload public key once, at boot. Before the rotation reaches it, tower holds an ephemeral key at version 1.
- Herald's first generation is also version 1. The envelope names its key by version alone, so herald decrypts with the wrong private key, which gives `oaep decoding error`.
- Step 5's restart wait (S-0039, D-0060) goes on when tower's restart has not begun within 45s. In the S-0038 instance, tower took its lock 5s after the invite was created.

## Tasks

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0197: step 5 requires herald's and tower's restarts, and dies naming the workload if neither comes | `integration/scripts/lib.sh`, `integration/scripts/scenario-golden-path.sh`, `integration/README.md` |
| 1 | T-0199: tower's ephemeral herald key takes version 0, with a spec that reproduces the OAEP error | `tower/src/lib/herald-payload-crypto.ts`, `tower/spec/behavior/herald-payload-crypto.spec.ts`, `tower/src/server.ts` |
| 2 | T-0200: a fresh `s-0032` deploy and two reruns pass step 5, then `flai issue close I-0027` | I-0027's file, `design/issues/summary.md` |

T-0197 and T-0199 share no path, so they run together. T-0200 waits for both.

## Figures

- The forecast is 1h30m: flai's 58m, plus 30m for the kluster runs.
- The cost of delay is 75 USD a week, as `flai cod` works it out from the inputs.

## Assumptions

- Requiring the restart is the right fix for the harness, and tower keeps its fetch-once, restart-on-change pattern (ADR-0004). Reloading the key in place would be a design change, so I did not plan it.
- T-0199 makes the failure clear; it does not prevent it. Drop it if you want the story to change only the harness.
- The cost of delay inputs count one occurrence. I-0027 now records four, from 2026-11-14 to 2026-11-18. At 30m each over one 168h cycle, the inputs would be 2h, or 300 USD a week. The inputs are yours, so I left them as they are.

### 2026-11-27T23:44:22Z agent (recommendation)
Recommended: approve the plan as written, with T-0199 kept in.

Requiring the restarts in step 5 fixes the harness within ADR-0004's fetch-once, restart-on-change pattern, so no design changes. T-0199 is worth its cost: with the ephemeral key at version 0, a later race shows as a version mismatch rather than an OAEP decoding error, which is what took four occurrences to diagnose.

For you alone: the cost of delay inputs count one occurrence and I-0027 records four. The planner's figure for four is 2h lost per cycle, 300 USD a week, against 75 now. That would put S-0032 ahead of every other backlog story under a cost of delay order. The inputs are yours; I have not changed them.

### 2026-11-28T21:45:26Z alex
Resolved: S-0032 was accepted
