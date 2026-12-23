---
id: D-0148
title: Portcullis's Rust workspace is not rustfmt-clean and its test tier runs no rustfmt, so a story writes new Rust in the surrounding file's style and does not run cargo fmt over the workspace
kind: decision
sources: [S-0085]
topics: [portcullis, rust, code]
paths: [portcullis, scripts/test.sh]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0145]
---

# D-0148 Portcullis's Rust workspace is not rustfmt-clean and its test tier runs no rustfmt, so a story writes new Rust in the surrounding file's style and does not run cargo fmt over the workspace

S-0085's agent added a shared test helper to portcullis and decided: "Left `portcullis/TESTING.md`'s prose and the new helper in the repository's own style, not rustfmt's: the workspace is not rustfmt-clean and its tier runs no rustfmt."

Portcullis has no `rustfmt.toml`, and `scripts/test.sh` runs no `cargo fmt --check`; the tier's gates are `cargo build`, `cargo clippy --workspace --all-targets -- -D warnings`, and the tests (`portcullis/TESTING.md`). Running `cargo fmt` over the workspace would rewrite files a story does not touch and widen its diff past its touches.

Source: S-0085 (wip/archive/agents/S-0085.md, Decisions).
