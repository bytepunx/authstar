---
id: D-0113
title: "Check authstar-client's Rust 1.78 floor locally in a rust:1.78 container with its cargo home and target under the git-ignored bin/<story>/, never by installing a toolchain on the host"
kind: decision
sources: [S-0054]
topics: [authstar-client, rust, testing, tooling]
paths: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/.cargo/config.toml, ".github/workflows/ci.yml"]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: [S-0094, T-0399]
---

# D-0113 Check authstar-client's Rust 1.78 floor locally in a rust:1.78 container with its cargo home and target under the git-ignored bin/<story>/, never by installing a toolchain on the host

`authstar-client` (`clients/rust/`) sets `rust-version = "1.78"`, and its `Cargo.lock` holds back `time`, `simple_asn1`, and `wiremock` for that floor (`design/tech/tech-stack.md` § authstar-client). CI's `rust-client` job checks the library on 1.78, but a story that changes the crate or its lock needs to know before review that the floor still holds.

S-0054 checked it without touching the host. Its narrative's Decisions record: "The 1.78 floor is checked in a `rust:1.78` container with its cargo home and target under the git-ignored `bin/S-0054/`, rather than installing a toolchain on the host; `cargo check --all-features --locked` passed there after T-0253, T-0254, and T-0255."

So a later story does the same: run `cargo check --all-features --locked` in `clients/rust` inside a `rust:1.78` container, with `CARGO_HOME` and the target folder under `bin/<S-nnnn>/`, which `.gitignore` leaves out. `safety.md` forbids installing or upgrading tools on the operator's machine to ease one's own work.

Source: S-0054 (`wip/archive/agents/S-0054.md`, Decisions).
