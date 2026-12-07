---
id: T-0372
type: task
nature: improvement
title: Record in an ADR that chronicle and portcullis run a restart supervisor as PID 1 too
status: done
parent: S-0084
owner: bytepunx
created: 2026-12-05T20:13:51Z
updated: 2026-12-06T08:09:16Z
transitions:
  - to: ready
    at: 2026-12-06T08:08:48Z
    by: agent-S-0084
  - to: in-progress
    at: 2026-12-06T08:08:48Z
    by: agent-S-0084
  - to: done
    at: 2026-12-06T08:09:16Z
    by: agent-S-0084
stream: S-0084
tags: [chronicle, portcullis]
touches: [design/adrs/README.md]
usage:
  source: log
  seconds: 28
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 840
      cache_read: 408113
      cache_write: 3562
      cost: 0.1251
---
# T-0372 Record in an ADR that chronicle and portcullis run a restart supervisor as PID 1 too

## Work

I-0062 recommends no fix, and the story's goal asks for one to be proposed before it is built. [ADR-0117](../../../design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md) is accepted and says chronicle and portcullis are outside its decision, so it cannot be edited. This task waits for nothing.

Write a new ADR with `flai adr new`, refining ADR-0117 and ADR-0004. The planner predicted its number and slug; `flai adr new` sets them, so widen the story's touches if they differ. Record:

- chronicle gets its own copy of the Node supervisor: `src/restart-supervisor.ts` with its behaviour in `src/lib/restart-supervisor.ts`, and `src/lib/restart-on-bundle-change.ts` exporting `RESTART_EXIT_CODE` (75) and the bounded lock release of D-0062. Its image's `CMD` becomes `node dist/restart-supervisor.js`. The restart branch releases the lock before it exits, which chronicle's `server.ts` does not do today: its `shutdown` calls `process.exit(0)` before `lock.release()`.
- portcullis gets a supervisor binary, `portcullis-supervisor`, from a new workspace crate `crates/authstar-supervisor`, built on tokio, which the workspace already uses, so no new dependency. The image's `ENTRYPOINT` runs it, and it runs `/portcullis` as its child. portcullis's restart branch exits 75 instead of 0.
- Both keep ADR-0117's rules: restart on 75 at once, pass any other exit through, 128 plus the signal's number when a signal killed the child, forward SIGTERM and SIGINT and then exit, and more than 5 restarts within 60 s end the container with 75.
- Each server's listening line contains `listening on`, so `relisten_logged` in `integration/scripts/lib.sh` ends their restart waits as it does tower's.

Name the alternatives: a restart loop in `main()` (ruled out by ADR-0004, as in ADR-0117), a second binary inside `authstar-proxy`, and tini or another off-the-shelf init, which reaps but does not restart.

## Done when

- The ADR is accepted, names ADR-0117 in `refines`, and `design/adrs/README.md` lists it.
- `flai check --strict` and the markdown lint pass on both files.

## Notes
