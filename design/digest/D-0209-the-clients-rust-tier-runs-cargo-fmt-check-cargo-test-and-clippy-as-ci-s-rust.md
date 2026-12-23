---
id: D-0209
title: The clients/rust tier runs cargo fmt --check, cargo test, and clippy as CI's rust-client job does, but not --locked, the publish dry-run, or the 1.78 check, which stay with CI
kind: decision
sources: [S-0145, TH-0295]
topics: [authstar-client, rust, testing, code]
paths: [scripts/test.sh, clients/rust, ".github/workflows/ci.yml", scripts/README.md, docs/contributors/index.md]
date: 2026-12-23
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0209 The clients/rust tier runs cargo fmt --check, cargo test, and clippy as CI's rust-client job does, but not --locked, the publish dry-run, or the 1.78 check, which stay with CI

CI's `rust-client` job failed on main at 9c455b7b at `cargo fmt --check` on `clients/rust/examples/conformance.rs` and `clients/rust/tests/conformance.rs`, which S-0127 wrote. The local `authstar-client` tier, `scripts/test.sh clients/rust`, ran only `cargo test` and clippy, so S-0127's close-out passed what CI refused. S-0145's narrative records the root cause: "CI's rust-client job runs `cargo fmt --check`, the local authstar-client tier (scripts/test.sh clients/rust) runs only cargo test and clippy, so S-0127's unformatted conformance files passed the close-out and failed CI."

S-0145 (accepted 2026-12-23) formatted the two files and added `cargo fmt --check` to the tier, ahead of `cargo test` and clippy. So `clients/rust` is rustfmt-clean and its tier keeps it so, unlike portcullis's workspace (D-0148). A story that changes the crate runs `cargo fmt` over `clients/rust` alone. CI's paths filter already starts `rust-client` for any change under `clients/rust/**`, so no CI change was needed.

The tier still leaves three of CI's steps to CI. S-0145 declined TH-0295's proposal to add `--locked`: "Locally, a stale Cargo.lock is rewritten in the worktree and the close-out commits it, so CI's --locked then passes. The publish dry-run and the 1.78 check stay with CI, as the planner recommended." A story that needs the 1.78 floor checked before review does it as D-0113 says.

Source: S-0145 (`wip/archive/agents/S-0145.md` § Decisions, and its story's Notes § Planning); TH-0295.
