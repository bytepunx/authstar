---
id: ADR-0121
title: "Chronicle and portcullis run a restart supervisor as PID 1 too, so neither container exits for a signet restart"
status: accepted
date: 2026-12-06
supersedes: []
superseded_by: []
refines: [ADR-0117]
---

# ADR-0121 Chronicle and portcullis run a restart supervisor as PID 1 too, so neither container exits for a signet restart

## Context

[ADR-0117](0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md) gave tower, herald, and keep a restart supervisor as PID 1, so that a signet restart starts the server again in the same container and the kubelet never backs off a second restart within minutes. It left chronicle and portcullis outside its decision. Both still end their container on a restart: chronicle's `node dist/server.js` and portcullis's `/portcullis` are PID 1, and each exits 0 after taking the restart lock ([I-0062](../issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md)). A second bundle change soon after the first leaves either one down about 10s longer, as I-0041 measured for tower.

chronicle's restart branch also calls `process.exit(0)` inside `shutdown` before it reaches `lock.release()`, so it never releases the lock itself and relies on the exit closing its connection to signet.

## Decision

chronicle and portcullis each run a restart supervisor as PID 1 with ADR-0117's contract, which starts the server again when it exits 75 for a signet restart.

- The server's restart branch exits with 75 (EX_TEMPFAIL), which no other path exits with, and the supervisor starts it again at once as a fresh process with a fresh bundle fetch (ADR-0004).
- Any other exit ends the supervisor with the server's code, or 128 plus the signal's number when a signal killed it.
- SIGTERM and SIGINT go on to the server, and the supervisor then exits with its code rather than starting it again.
- More than 5 restarts within 60s end the container with 75, leaving a restart loop to the kubelet's back-off.
- After a restart the server logs a listening line containing `listening on`, which the golden path's restart wait reads as the end of an in-container restart.

How each gets it:

- **chronicle** gets its own copy of the Node supervisor, `src/restart-supervisor.ts` and `src/lib/restart-supervisor.ts`, and of `src/lib/restart-on-bundle-change.ts`, as tower, herald, and keep keep theirs apart (ADR-0113, ADR-0117). Its restart branch closes the app and its other resources, releases the lock with the 2s bound S-0038 set (D-0062), and only then exits 75. Its image's `CMD` is `node dist/restart-supervisor.js`.
- **portcullis** gets a new workspace crate, `authstar-supervisor`, whose `portcullis-supervisor` binary runs `/portcullis` as a child on tokio. The behaviour sits in the crate's library, behind a trait for the child, so it is tested without a process. The image is distroless, with no Node and no shell, so a Rust binary is the supervisor; its `ENTRYPOINT` is `/portcullis-supervisor`. The crate depends only on what the workspace already locks (tokio, tracing, tracing-subscriber).

## Consequences

- A signet restart of chronicle or portcullis no longer changes its pod's restart count or name. The golden path's `wait_for_signet_restart` (`integration/scripts/lib.sh`) ends their restart wait on the listening line after the restart-lock line, as for the other three.
- The port still closes for the moment between the old server's close and the new one's listen.
- Every authstar service that takes signet's restart lock now keeps its container across a restart.

## Alternatives considered

- tini or dumb-init as PID 1: they forward signals and reap children but never start a child again, so the container still exits.
- A second binary inside `authstar-proxy`: it would pull the proxy's dependencies into the supervisor and mix two programs in one crate; a crate of its own keeps the supervisor small and its tests apart.
- A restart loop inside portcullis's `main()`: ADR-0004 rules out in-process restarts, since state would carry across them.
- A shared Node package for the supervisor: ADR-0117 keeps one copy per service, and chronicle follows it.
