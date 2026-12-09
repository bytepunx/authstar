---
id: T-0397
type: task
nature: improvement
title: Move clients/rust's MSRV-aware resolver setting out of its .cargo folder into the environment cargo runs in
status: done
parent: S-0094
owner: bytepunx
created: 2026-12-06T07:25:19Z
updated: 2026-12-08T22:59:53Z
transitions:
  - to: ready
    at: 2026-12-08T22:59:29Z
    by: agent-S-0094
  - to: in-progress
    at: 2026-12-08T22:59:29Z
    by: agent-S-0094
  - to: done
    at: 2026-12-08T22:59:53Z
    by: agent-S-0094
stream: S-0094
tags: [tooling, authstar-client, rust]
touches: [clients/rust/.cargo/config.toml, scripts/test.sh, scripts/install.sh, scripts/README.md, ".github/workflows/ci.yml", design/tech/tech-stack.md]
after: [T-0395]
usage:
  source: log
  seconds: 24
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 498
      cache_read: 335613
      cache_write: 5421
      cost: 0.1205
---
# T-0397 Move clients/rust's MSRV-aware resolver setting out of its .cargo folder into the environment cargo runs in

## Work

This task builds option 1 of T-0395's thread, and waits for T-0395 because the operator's answer there chooses the option. When the operator chose another, rewrite this task's touches and work to fit it before starting, and say why in the narrative's `## Decisions`.

Set `CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback` for every cargo command that runs in `clients/rust`: the `run_in clients/rust` lines of `scripts/test.sh` and `scripts/install.sh`, and the `rust-client` job's `env` in `.github/workflows/ci.yml`. Move the comment `clients/rust/.cargo/config.toml` carries now, which says what the setting does and that it cannot hold `simple_asn1` at 0.6.3, beside the setting in one of those places, and point the others at it. Leave portcullis's cargo commands as they are.

Delete `clients/rust/.cargo/config.toml` and its folder. The deletion is itself held as a protected path: ask for it once, as TH-0127 asked for the write.

Update `design/tech/tech-stack.md` § authstar-client, which names `clients/rust/.cargo/config.toml` as what asks cargo for MSRV-aware resolution, and the `test.sh` and `install.sh` rows of `scripts/README.md` if they name the setting.

## Done when

- No file under a `.cargo` folder is tracked: `git ls-files` lists none.
- `scripts/test.sh`, `scripts/install.sh`, and CI's `rust-client` job run cargo in `clients/rust` with `CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback`.
- `design/tech/tech-stack.md` names where the setting lives now.
- `flai test` on `scripts/test.sh` and `clients/rust/Cargo.toml` passes.

## Notes
