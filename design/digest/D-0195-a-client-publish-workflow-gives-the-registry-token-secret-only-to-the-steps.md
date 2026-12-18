---
id: D-0195
title: A client publish workflow gives the registry token secret only to the steps that check and use it, never the job env, since the test step runs third-party build code
kind: decision
sources: [S-0131, T-0529]
topics: [release, clients, ci, security]
paths: [".github/workflows/publish-rust.yml"]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0195 A client publish workflow gives the registry token secret only to the steps that check and use it, never the job env, since the test step runs third-party build code

S-0131 added `.github/workflows/publish-rust.yml`, which publishes `authstar-client` to crates.io on a `rust-v*` tag. Its first version publishes with the repository secret `CARGO_REGISTRY_TOKEN`, until crates.io's trusted publisher takes over (`docs/operators/index.md` § Publishing the Rust client crate to crates.io).

Its narrative's Decisions, for T-0529: "in publish-rust.yml only the token-check and publish steps see the CARGO_REGISTRY_TOKEN secret; the subagent's draft put it in the job env, where the test step, which runs third-party build code, would hold it."

So a publish workflow for another client, such as PyPI, Maven Central, NuGet, RubyGems, or Hex, sets its registry secret in the `env` of the step that checks whether it is set and of the step that publishes, and nowhere else. The test step builds and runs dependencies' code, which must not see the secret.

Source: S-0131 (`wip/archive/agents/S-0131.md` § Decisions), T-0529.
