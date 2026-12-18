---
id: D-0196
title: A client package published to a registry carries its own short README, linking to its language's section of clients/README.md, not the whole multi-language README
kind: decision
sources: [S-0131, T-0529]
topics: [release, clients, documentation]
paths: [clients/rust/README.md, clients/rust/Cargo.toml, clients/README.md]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0196 A client package published to a registry carries its own short README, linking to its language's section of clients/README.md, not the whole multi-language README

S-0131 readied `authstar-client` for crates.io and had to choose the readme the registry shows. Its narrative's Decisions, for T-0529: "the crate has its own short clients/rust/README.md as its crates.io readme, linking to clients/README.md § Rust rather than packaging the whole multi-language README. The package includes src, Cargo.toml, Cargo.lock, and README.md only."

So a story that publishes another client package to its registry gives it a short README of its own in its package folder, which links to its language's section of `clients/README.md`. The full guide stays in one place, and the package ships only what it needs.

Source: S-0131 (`wip/archive/agents/S-0131.md` § Decisions), T-0529.
