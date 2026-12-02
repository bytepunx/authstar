---
id: D-0112
title: Client libraries under clients/ are licensed Apache-2.0, as clients/LICENSE is, not UNLICENSED as portcullis and the services are
kind: decision
sources: [S-0054]
topics: [authstar-client, rust, clients, dependencies]
paths: [clients/LICENSE, clients/rust/Cargo.toml, clients/typescript/core/package.json, clients/typescript/fastify/package.json]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0112 Client libraries under clients/ are licensed Apache-2.0, as clients/LICENSE is, not UNLICENSED as portcullis and the services are

S-0054 made the Rust crate `authstar-client` and had to pick its license. Its narrative's Decisions record: "License set to Apache-2.0, as `clients/LICENSE` and both TypeScript packages have, not portcullis's UNLICENSED."

So a client library under `clients/` carries `Apache-2.0`: `clients/rust/Cargo.toml` (`license = "Apache-2.0"`), `clients/typescript/core/package.json`, and `clients/typescript/fastify/package.json` all do, under `clients/LICENSE`. The services do not: portcullis's workspace `Cargo.toml` says `license = "UNLICENSED"`. A new client, in any language, takes `Apache-2.0` too, so an upstream can depend on it.

Source: S-0054 (`wip/archive/agents/S-0054.md`, Decisions).
