---
id: D-0190
title: A new client package starts at 0.0.0 in its package file and the release-please manifest, so its first feat release is 0.1.0
kind: decision
sources: [S-0130, S-0131, T-0529, S-0132, T-0537, S-0133, T-0548, S-0135, T-0562]
topics: [release, clients, typescript, rust, go, python, dotnet]
paths: [clients/.release-please-manifest.json, clients/release-please-config.json, clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/python/pyproject.toml, clients/dotnet/Directory.Build.props]
date: 2026-12-17
status: active
absorbed_by: ""
asked_again: []
cited: [S-0131, S-0132]
---

# D-0190 A new client package starts at 0.0.0 in its package file and the release-please manifest, so its first feat release is 0.1.0

S-0130 added four npm packages, `@bytepunx/authstar-express`, `-hono`, `-koa`, and `-nestjs`, as release-please components beside `core` and `fastify`. Its narrative records under Decisions: "New packages start at 0.0.0 in package.json and the release-please manifest; their first feat release is 0.1.0."

`clients/.release-please-manifest.json` holds `typescript/express`, `typescript/hono`, `typescript/koa`, and `typescript/nestjs` at `0.0.0`, and `docs/operators/index.md` names `express-v0.1.0` as the first release tag an owner publishes by hand (D-0006). So a story that adds a client package, in any language release-please versions, starts it at 0.0.0 rather than choosing a first version itself.

S-0131 (accepted 2026-12-18) did the same for the Rust crate `authstar-client` when it made it a release-please component, though the crate already existed and its task said otherwise. Its narrative's Decisions, for T-0529: "the crate starts at 0.0.0 in Cargo.toml, Cargo.lock, and the release-please manifest, so its first feat release is 0.1.0, tagged rust-v0.1.0 (D-0190). This overrides the task's 'at the crate's current version', which would have made the first release 0.2.0." So the rule holds for an existing package released for the first time too: its version file, its lock, and the manifest all start at 0.0.0.

S-0132 (accepted 2026-12-18) did the same for the Go module under `clients/go`. Its narrative's Decisions, for T-0537: "the manifest starts the go package at 0.0.0, as D-0190 says for a new client package, so the first release is clients/go/v0.1.0. The task's text said 0.1.0, which would have made the first release 0.2.0. The tag form comes from release-please's tag-name.ts: component clients/go, separator /." A Go module has no version in a package file, so the release-please manifest alone carries the 0.0.0, and its tag takes the `clients/go/vX.Y.Z` form the Go toolchain needs (`design/tech/tech-stack.md` § authstar Go client module).

S-0133 (accepted 2026-12-22) did the same for the Python package `authstar-client`. Its narrative's Decisions, for T-0548: "the manifest and pyproject.toml start at 0.0.0, as rust, go, and elixir do, so release-please's first feature release is 0.1.0 (python-v0.1.0)."

S-0135 (accepted 2026-12-22) did the same for the .NET packages `Authstar.Client` and `Authstar.Client.AspNetCore`, again over a task that said 0.1.0. Its narrative's Decisions, for T-0562: "version starts at 0.0.0 in Directory.Build.props and the manifest, as the sibling components do, rather than the task's 0.1.0; release-please type simple with the generic updater on the x-release-please-version marker." A version file release-please has no type for, such as `Directory.Build.props`, takes the `simple` type and the generic updater on that marker.

Source: S-0130 (`wip/archive/agents/S-0130.md` § Decisions); S-0131 (`wip/archive/agents/S-0131.md` § Decisions), T-0529; S-0132 (`wip/archive/agents/S-0132.md` § Decisions), T-0537; S-0133 (`wip/archive/agents/S-0133.md` § Decisions), T-0548; S-0135 (`wip/archive/agents/S-0135.md` § Decisions), T-0562.
