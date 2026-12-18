---
id: T-0529
type: task
nature: feature
title: authstar-client is a release-please component that CI dry-runs and a workflow publishes to crates.io on its tag
status: done
parent: S-0131
owner: bytepunx
created: 2026-12-16T05:59:30Z
updated: 2026-12-17T21:02:54Z
transitions:
  - to: ready
    at: 2026-12-17T20:59:07Z
    by: agent-S-0131
  - to: in-progress
    at: 2026-12-17T20:59:07Z
    by: agent-S-0131
  - to: done
    at: 2026-12-17T21:02:54Z
    by: agent-S-0131
stream: S-0131
tags: [clients, rust, release, ci]
touches: [clients/rust/Cargo.toml, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-rust.yml", ".github/workflows/ci.yml", docs/operators/index.md, clients/rust/README.md, clients/rust/Cargo.lock]
after: [T-0528]
usage:
  source: log
  seconds: 227
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 38
      output: 15520
      cache_read: 3032018
      cache_write: 63700
      cost: 1.3422
---
# T-0529 authstar-client is a release-please component that CI dry-runs and a workflow publishes to crates.io on its tag

## Work

Make the crate publishable: drop `publish = false`, and give `Cargo.toml` the metadata crates.io needs (description, license, repository, readme, keywords, categories). Make sure the path dev-dependency on portcullis's middleware carries no version, so `cargo publish` leaves it out.

Add `rust` to `clients/release-please-config.json` as a `rust` component and to the manifest at the crate's current version. Add `cargo publish --dry-run --locked` to CI's `rust-client` job. Write `.github/workflows/publish-rust.yml`: on the component's tag, test, then `cargo publish`, authenticated by crates.io Trusted Publishing where it is available to the crate, else by a `CARGO_REGISTRY_TOKEN` secret. In `docs/operators/index.md`, list what the operator sets up once: the crate's owner on crates.io and its trusted publisher or the secret.

Check that the name `authstar-client` is free on crates.io; if it is taken, ask on the story's thread before going on.

It waits for T-0528, the last code change: the dry run packages the crate as it ships.

## Done when

- `cargo publish --dry-run --locked` passes in `clients/rust`.
- The operators guide names the crate and the step.

## Notes
