---
id: T-0221
type: task
nature: improvement
title: Record in ADR 0115 that tower, herald, and keep run a restart supervisor that starts the server again on a restart-lock exit
status: done
parent: S-0042
owner: bytepunx
created: 2026-11-28T00:03:16Z
updated: 2026-11-29T12:19:36Z
transitions:
  - to: ready
    at: 2026-11-29T12:13:09Z
    by: agent-S-0042
  - to: in-progress
    at: 2026-11-29T12:13:09Z
    by: agent-S-0042
  - to: done
    at: 2026-11-29T12:19:36Z
    by: agent-S-0042
stream: S-0042
tags: [tower, herald, keep]
touches: [design/adrs/README.md, design/system/overview.md, design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md]
usage:
  source: log
  seconds: 387
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 39
      output: 9658
      cache_read: 3499821
      cache_write: 46405
      cost: 1.2645
---
# T-0221 Record in ADR 0115 that tower, herald, and keep run a restart supervisor that starts the server again on a restart-lock exit

## Work

Waits for no task: it is the first layer, beside tower's supervisor. It writes the decision the plan's thread settles, and it shares no path with the code tasks.

- Write `design/adrs/0115-node-services-run-a-restart-supervisor-that-starts-the-server-again-on-a-restart.md`, accepted, refining ADR-0004 § "Live changes trigger a coordinated restart, not a hot-reload". Take the next free number if 0115 is gone by then.
- Context: I-0041. Each restart-lock exit ends the container, and the kubelet backs off a second exit within 10 minutes, about 10s at first and doubling after that.
- Decision:
  - The image's `CMD` is a restart supervisor, `dist/restart-supervisor.js`.
  - The supervisor starts `dist/server.js` again at once when it exits with `RESTART_EXIT_CODE`.
  - It passes any other exit on to the kubelet.
  - It bounds the respawns, so a restart loop still backs off.
  - Each restart stays a fresh process with a fresh bundle fetch, so ADR-0004's "the replacement process fetches the fresh bundle on its own normal startup" holds. The supervisor is part of the service's own image, not the sidecar ADR-0004 rules out.
- Consequences:
  - Bundle changes no longer show in a pod's restart count.
  - The supervisor's log line marks each restart.
  - chronicle and portcullis keep exiting until their own stories.
- Alternatives considered:
  - A restart loop inside `main()`: same process, module state carried across.
  - Tuning the kubelet's CrashLoop back-off with an alpha feature gate: a host change, and not ours in production.
  - Accepting the delay, which S-0039's harness waits cover.
- Add its row to `design/adrs/README.md`.

## Done when

- The ADR exists with `status: accepted` and links ADR-0004 and I-0041.
- `design/adrs/README.md` lists it.
- `flai check --strict` and the markdown lint pass on both files.

## Notes

The planner drafted this task. Write it to the decision the plan's thread on S-0042 settles, which may differ from the proposal above.
