---
id: T-0377
type: task
nature: improvement
title: Make portcullis exit 75 on a restart and run it under portcullis-supervisor in its image
status: done
parent: S-0084
owner: bytepunx
created: 2026-12-05T20:14:16Z
updated: 2026-12-06T08:23:29Z
transitions:
  - to: ready
    at: 2026-12-06T08:20:59Z
    by: agent-S-0084
  - to: in-progress
    at: 2026-12-06T08:20:59Z
    by: agent-S-0084
  - to: done
    at: 2026-12-06T08:23:29Z
    by: agent-S-0084
stream: S-0084
tags: [portcullis]
touches: [portcullis/crates/authstar-proxy/src/main.rs, portcullis/Dockerfile, portcullis/TESTING.md, portcullis/README.md]
after: [T-0375]
usage:
  source: log
  seconds: 150
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 8
      output: 1511
      cache_read: 733969
      cache_write: 6406
      cost: 0.225
---
# T-0377 Make portcullis exit 75 on a restart and run it under portcullis-supervisor in its image

## Work

It waits for T-0375: the Dockerfile builds and runs the binary that task adds.

- `portcullis/crates/authstar-proxy/src/main.rs`: the restart arm of the `tokio::select!`, after it releases the lock, exits with a `RESTART_EXIT_CODE` constant of 75 instead of 0. Every other path exits as now. Make the listening line read `portcullis listening on <addr>`, keeping `addr` as a field, so that `relisten_logged` matches it.
- `portcullis/Dockerfile`: build `-p authstar-supervisor` beside `-p authstar-proxy`, copy `portcullis-supervisor` into the runtime stage, and make it the `ENTRYPOINT`, running `/portcullis`. Say why in a comment, naming the ADR from T-0372.
- `portcullis/TESTING.md` and `portcullis/README.md`: say that a signet restart now keeps the container, and where its tests are.

## Done when

- The image builds, and `docker run` of it shows `portcullis-supervisor` as PID 1 with `/portcullis` as its child.
- `cargo test` and `cargo clippy` on the workspace pass, and `flai test` on the changed paths passes.

## Notes
