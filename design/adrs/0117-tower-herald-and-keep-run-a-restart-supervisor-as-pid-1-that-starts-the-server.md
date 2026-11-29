---
id: ADR-0117
title: "Tower, herald, and keep run a restart supervisor as PID 1 that starts the server again when it exits for a signet restart, so the container never exits for one"
status: accepted
date: 2026-11-29
supersedes: []
superseded_by: []
refines: [ADR-0004]
---

# ADR-0117 Tower, herald, and keep run a restart supervisor as PID 1 that starts the server again when it exits for a signet restart, so the container never exits for one

## Context

ADR-0004 has a service exit on a signet bundle change, after it takes the fleet-wide restart lock, so that "the replacement process fetches the fresh bundle on its own normal startup". In tower, herald, and keep, `node dist/server.js` was the container's PID 1. Each restart-lock exit therefore ended the container, and the kubelet restarted it under `restartPolicy: Always`. The kubelet backs off a container that exits a second time within 10 minutes, even with exit 0. So a second bundle change soon after the first kept the service down about 10s longer ([I-0041](../issues/I-0041-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md)). The golden path makes such pairs: tower restarts after step 1's provisioning and again after step 5's key rotation.

## Decision

Each of tower, herald, and keep has a restart supervisor, `src/restart-supervisor.ts`, whose behaviour is in `src/lib/restart-supervisor.ts`. Its image's `CMD` is `node dist/restart-supervisor.js`.

- The supervisor runs `dist/server.js` as a child, with the container's stdio.
- The restart branch of `server.ts` exits with `RESTART_EXIT_CODE`, 75 (EX_TEMPFAIL), which `src/lib/restart-on-bundle-change.ts` exports and no other path exits with.
- On that code the supervisor starts the server again at once. Each restart is still a fresh process with a fresh bundle fetch, as ADR-0004 requires; only the container stays.
- On any other exit it exits with the server's code, or 128 plus the signal's number when a signal killed the server. A crash still reaches the kubelet and its back-off.
- It forwards SIGTERM and SIGINT to the server and then exits with the server's code rather than starting it again.
- More than 5 restarts within 60s end the container with 75, which leaves a restart loop to the kubelet's back-off.

The three copies of the module and its spec are kept apart, one per service, as with `restart-on-bundle-change.ts` and `tower-tls.ts` (ADR-0113).

## Consequences

- A signet restart of tower, herald, or keep no longer changes its pod's restart count or name. The golden path's `wait_for_signet_restart` (`integration/scripts/lib.sh`) counts a listening line after the restart-lock line as the end of such a restart.
- The port still closes for the moment between the old server's close and the new one's listen, so the harness keeps its restart waits.
- chronicle and portcullis still exit their containers on a restart, and can still be backed off. They are outside this decision.

## Alternatives considered

- A restart loop inside `main()`: no second process, but module state carries across restarts, which ADR-0004's "no in-process hot-patching" rules out.
- Tuning the kubelet's CrashLoop back-off: a host feature gate, outside what authstar controls in a customer's cluster.
- Accepting the delay: S-0039's harness waits cover it, but production pays it on every pair of bundle changes within minutes. The operator finalized S-0042 with the supervisor as its plan (TH-0099).
