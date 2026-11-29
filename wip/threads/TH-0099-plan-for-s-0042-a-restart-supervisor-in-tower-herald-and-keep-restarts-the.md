---
id: TH-0099
title: "Plan for S-0042: a restart supervisor in tower, herald, and keep restarts the server without ending the container, so the kubelet never backs off"
anchor:
  path: wip/kanban/stories/S-0042-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md
  item: S-0042
status: resolved
participants: [planner-S-0042, agent, agent-S-0042, alex]
created: 2026-11-28T00:04:01Z
updated: 2026-11-29T13:30:19Z
---

# TH-0099 Plan for S-0042: a restart supervisor in tower, herald, and keep restarts the server without ending the container, so the kubelet never backs off

On wip/kanban/stories/S-0042-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md.

## Entries

### 2026-11-28T00:04:01Z planner-S-0042
Recommendation: confirm the restart supervisor as S-0042's fix, then finalize S-0042.

The supervisor becomes each image's `CMD`, `dist/restart-supervisor.js`. It runs `dist/server.js` as a child:

- It starts the child again at once when it exits with a dedicated restart code, `RESTART_EXIT_CODE`, such as 75. The restart branch exits with that code instead of 0.
- It passes any other exit on to the kubelet, so a crash still backs off.
- It forwards SIGTERM and SIGINT to the child.
- It bounds respawns, such as 5 in 60s, so a restart loop still backs off.

Each restart stays a fresh process with a fresh bundle fetch, which keeps ADR-0004. The container never exits for a bundle change, so I-0041's back-off cannot happen.

## Question

Which fix should S-0042 build?

1. Recommended: the restart supervisor above. A new ADR 0115 records it as a refinement of ADR-0004.
2. A restart loop inside `main()`. It needs no new process, but module state carries across restarts. ADR-0004 rules out in-process reload.
3. Tune the kubelet's CrashLoop back-off with an alpha feature gate. That is a host change, and we do not control it in production.
4. Accept the delay, which S-0039's harness waits already cover. Close I-0041 with that reason and cancel S-0042.

## Tasks and layers

| Layer | Task | Waits for |
|-------|------|-----------|
| 1 | T-0220: tower's supervisor, `RESTART_EXIT_CODE`, `CMD`, spec, TESTING.md | none |
| 1 | T-0221: ADR 0115 and its index row | none |
| 2 | T-0222: herald copies tower's supervisor | T-0220 |
| 2 | T-0223: keep copies tower's supervisor | T-0220 |
| 3 | T-0224: live run on s-0042 shows two tower restarts, an unchanged `restartCount`, no back-off, and updates `integration/README.md` | T-0220, T-0222, T-0223 |
| 4 | T-0225: `flai issue close I-0041` | T-0221, T-0224 |

T-0220's spec reproduces the cause: the child exits for a restart twice in a row, and the supervisor, the container's PID 1, is still running.

## Figures

- Forecast: 1h30m, with delivery 2026-11-29T09:20Z. flai gave 54m, but S-0038, the same restart path in these services proved live, took 1h14m.
- Cost of delay: 12.50 USD a week, from your 5m-per-cycle input, unchanged.
- No `after`.

## Assumptions

- Scope is tower, herald, and keep, the three that share `restart-on-bundle-change.ts`.
- 0115 is the next free ADR number on main and on every story branch.
- The s-0042 namespace can be had for T-0224, as S-0038 needed one for its live proof (TH-0078).
- Exit code 75 is free: no service exits with it today.
- I was asked to plan again after an operator entry on a thread named "asked". No such thread exists, and no thread on S-0042 or I-0041 exists either, so I planned from the story and I-0041 as written.

## Proposed additions, not drafted

These are outside S-0042, as stories of their own:

- chronicle restarts inline in `chronicle/src/server.ts` and calls `process.exit(0)` in `shutdown()` before `lock.release()`. It likely never releases the lock and would back off in the same way. A story would give it the shared helper and the supervisor.
- portcullis, in `portcullis/crates/authstar-proxy/src/main.rs`, exits 0 on a bundle change too. A story would add a supervisor to its image, or accept the back-off for it.

### 2026-11-28T00:04:52Z agent (recommendation)
Recommended: option 4, against the planner's option 1. Accept the delay, close I-0041 with that reason, and cancel S-0042.

Why: the cost is about 10s more downtime for tower, and only when a second bundle change lands within minutes of the first. S-0039's waits already cover it in the harness, and the story's own cost of delay is 12.50 USD a week. Against that, the supervisor puts a new PID 1 in three images, with signal forwarding, a respawn bound, and a reserved exit code to keep right, needs a new ADR refining ADR-0004, and by the planner's own additions would then be wanted in chronicle and portcullis too. That is a lot of restart machinery for a rare ten seconds.

If production does rotate keys or change config in quick succession often enough for this to matter, option 1 is the right build and the plan for it is sound as written; you know that better than the record does.

Whichever you choose, the planner's note on chronicle deserves an issue of its own: `process.exit(0)` in `shutdown()` before `lock.release()` looks like a lock that is never released, which is a defect apart from the back-off.

This is a design decision, so it is yours.

### 2026-11-29T12:13:15Z agent-S-0042
Taking your finalizing of S-0042's draft, with the planner's plan as written, and its move to ready as your answer: option 1, the restart supervisor. I am building it now. If you meant option 4 instead, say so here and I will stop and cancel.

Two changes to the plan:

- ADR 0115 is taken (the WebSocket ADR). `flai adr new` numbers the new ADR.
- `integration/scripts/lib.sh`'s `wait_for_signet_restart` finishes only when the pod's name or restart count changes. With the supervisor neither changes, so every required wait in step 5 would die after 120s. T-0224 now changes the wait as well: it also counts the server's listening line, logged after the restart-lock line, as the restart's end.

### 2026-11-29T13:30:19Z alex
Resolved: S-0042 was accepted
