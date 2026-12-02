---
id: T-0256
type: task
nature: feature
title: clients/rust is a sub-project with a test tier flai test runs, and CI builds it on stable and its rust-version
status: done
parent: S-0054
owner: bytepunx
created: 2026-11-28T04:56:09Z
updated: 2026-11-29T13:49:39Z
transitions:
  - to: ready
    at: 2026-11-29T13:43:14Z
    by: agent-S-0054
  - to: in-progress
    at: 2026-11-29T13:43:14Z
    by: agent-S-0054
  - to: done
    at: 2026-11-29T13:49:39Z
    by: agent-S-0054
stream: S-0054
tags: [clients, rust, scripts]
touches: [system-flow.yaml, scripts/test.sh, scripts/install.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md]
after: [T-0252]
usage:
  source: log
  seconds: 385
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 11593
      cache_read: 2683830
      cache_write: 41507
      cost: 1.0466
---
# T-0256 clients/rust is a sub-project with a test tier flai test runs, and CI builds it on stable and its rust-version

## Work

- Add `clients/rust` as a sub-project of kind `rust` with `flai subproject add`, under the crate's name from TH-0108. Do not hand-edit the `projects` list.
- Add a test tier to `system-flow.yaml`'s `tests`, named for the sub-project, beside `portcullis`'s. Its command is `[scripts/test.sh, clients/rust]`. Its `paths` are:
  - `clients/rust/**`
  - `portcullis/crates/authstar-middleware/src/jwt/internal.rs` and `portcullis/crates/authstar-middleware/src/keys.rs`, so that a change to portcullis's signing runs the crate's drift tests (T-0254)
  - `scripts/test.sh` and `scripts/lib-projects.sh`.
- `scripts/test.sh`: add `clients/rust` to its known projects. Run `cargo test --all-features` and `cargo clippy --all-targets --all-features -- -D warnings` there, as it runs portcullis.
- `scripts/install.sh`: run `cargo fetch` in `clients/rust`, as for portcullis.
- `scripts/README.md`: update the `test.sh` and `install.sh` rows.
- `docs/contributors/index.md`: say that `make install` and `make test` cover `clients/rust`, and that `scripts/test.sh clients/rust` runs it alone.
- `.github/workflows/ci.yml`:
  - Add a `clients/rust/**` filter. Include portcullis's signing files in it.
  - Add a job that builds, tests, and lints the crate on stable.
  - Add a step that runs `cargo check --all-features` on the crate's `rust-version` toolchain, when TH-0108 sets one.

This task waits for T-0252, since the tier fails until the crate exists. It shares no path with T-0253, T-0254, or T-0255, and may run beside them.

## Done when

- `flai test clients/rust/src/lib.rs` selects the new tier and passes
- `scripts/test.sh clients/rust` passes, and an unknown name still exits 2
- `flai check --strict` and the markdown lint pass

## Notes
