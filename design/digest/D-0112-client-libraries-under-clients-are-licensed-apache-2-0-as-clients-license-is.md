---
id: D-0112
title: Client libraries under clients/ are licensed Apache-2.0, as clients/LICENSE is, not UNLICENSED as portcullis and the services are
kind: decision
sources: [S-0054, S-0133, T-0548, S-0136]
topics: [authstar-client, rust, clients, dependencies, python, ruby, authstar-ruby]
paths: [clients/LICENSE, clients/rust/Cargo.toml, clients/typescript/core/package.json, clients/typescript/fastify/package.json, clients/python/pyproject.toml, clients/ruby/authstar-client.gemspec, clients/ruby/LICENSE]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: [S-0136]
---

# D-0112 Client libraries under clients/ are licensed Apache-2.0, as clients/LICENSE is, not UNLICENSED as portcullis and the services are

S-0054 made the Rust crate `authstar-client` and had to pick its license. Its narrative's Decisions record: "License set to Apache-2.0, as `clients/LICENSE` and both TypeScript packages have, not portcullis's UNLICENSED."

So a client library under `clients/` carries `Apache-2.0`: `clients/rust/Cargo.toml` (`license = "Apache-2.0"`), `clients/typescript/core/package.json`, and `clients/typescript/fastify/package.json` all do, under `clients/LICENSE`. The services do not: portcullis's workspace `Cargo.toml` says `license = "UNLICENSED"`. A new client, in any language, takes `Apache-2.0` too, so an upstream can depend on it.

A package declares the licence by its SPDX identifier and need not copy `clients/LICENSE` into its folder. S-0133's narrative's Decisions, for T-0548: "The package declares Apache-2.0 by SPDX and copies no licence file, as the Rust crate does, because hatchling cannot include clients/LICENSE." A build tool that packages only files below the package folder cannot reach `clients/LICENSE`, so the SPDX identifier is enough.

A package may ship a copy of the licence text in its own folder as well. S-0136, the Ruby gem (accepted 2026-12-23), did. Its narrative's Decisions: "clients/ruby/LICENSE is a copy of clients/LICENSE: a gem ships only files under its own folder (D-0112)." `clients/ruby/authstar-client.gemspec` declares `spec.license = "Apache-2.0"` and lists `LICENSE` in `spec.files`. Either way, the SPDX identifier `Apache-2.0` is what every client declares.

Source: S-0054 (`wip/archive/agents/S-0054.md`, Decisions); S-0133 (`wip/archive/agents/S-0133.md` § Decisions), T-0548; S-0136 (`wip/archive/agents/S-0136.md` § Decisions).
