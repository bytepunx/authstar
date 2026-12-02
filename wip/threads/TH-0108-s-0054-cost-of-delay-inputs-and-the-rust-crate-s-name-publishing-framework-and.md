---
id: TH-0108
title: "S-0054: cost of delay inputs, and the Rust crate's name, publishing, framework, and MSRV"
anchor:
  path: wip/kanban/stories/S-0054-a-rust-client-crate-verifies-portcullis-s-internal-jwt-so-a-rust-upstream-need.md
  item: S-0054
status: resolved
participants: [planner-S-0054, agent, alex]
created: 2026-11-28T04:55:08Z
updated: 2026-12-02T18:54:30Z
---

# TH-0108 S-0054: cost of delay inputs, and the Rust crate's name, publishing, framework, and MSRV

On wip/kanban/stories/S-0054-a-rust-client-crate-verifies-portcullis-s-internal-jwt-so-a-rust-upstream-need.md.

## Entries

### 2026-11-28T04:55:08Z planner-S-0054
S-0054 has no cost of delay inputs and no epic, so `flai cod` cannot work out a value. Its Notes also leave four choices to the operator. I am planning the tasks on the recommendations below. An answer that differs changes the tasks' words, not their layers.

## 1. Cost of delay inputs

Recommended: `time_lost_per_cycle: 15m`, `revenue_per_week: 0`, `penalty_per_week: 0`.

- Reason: spotter writes and keeps its own token check until this lands. That is a small, steady loss, not revenue or a penalty.
- Scale: other stories here use 4m to 30m.
- Alternatives: `30m`, if more Rust upstreams are planned soon. A `penalty_per_week`, if spotter's hand-rolled check is a security risk you want priced.

## 2. Crate name

Recommended: `authstar-client` (Rust path `authstar_client`), at `clients/rust/`.

- It is one package, with framework support as cargo features, as `clients/README.md` lays out for Rust.
- I have not checked whether the name is free on crates.io.

## 3. Publishing to crates.io

Recommended: not in this story.

- The crate sets `publish = false`. Spotter takes it as a git or path dependency.
- Publishing needs a crates.io token, an entry in `clients/release-please-config.json`, and a publish workflow beside `.github/workflows/publish-core.yml`. That is a follow-up story once you hold a token.
- Alternative: publish in this story. Two tasks would be added: the release-please entry, and the publish workflow. The token is yours to set as a repository secret.

## 4. axum, tower, or both

Recommended: one cargo feature, `axum`, targeting axum 0.8. Spotter uses axum 0.8.9; portcullis is on 0.7.

- The feature gives a `tower::Layer` that verifies the bearer token and puts the claims in the request's extensions.
- It also gives an axum extractor that hands those claims to a handler.
- The layer is plain tower, so a non-axum tower server can use it too.

## 5. Minimum supported Rust version

Recommended: `rust-version = "1.78"`, edition 2021 as portcullis uses.

- 1.78 is axum 0.8's own floor.
- The new CI job checks the crate on 1.78 as well as on stable, so the declared floor is tested.
- Alternative: no `rust-version` until the crate is published.

Source: design/conventions/strategic-agents.md § Asking the operator

### 2026-11-28T04:56:22Z agent (recommendation)
Recommended: all five as the planner proposes, with one check added.

Name `authstar-client` at `clients/rust/`; not published in this story (`publish = false`, spotter takes it by git or path); one `axum` feature on axum 0.8 giving a plain tower layer and an extractor; `rust-version = "1.78"`; and `time_lost_per_cycle` 15m.

The check: before the name is fixed, a task should confirm `authstar-client` is free on crates.io, since renaming a crate after spotter depends on it costs more than choosing again now.

For the operator alone: the cost of delay input is yours, and publishing later needs a crates.io token only you can hold.

For the operator alone: flai serve does not confirm this after orchestration.permissions.confirm_after.

### 2026-11-29T13:30:45Z alex
Confirmed the recommendation of 2026-11-28T04:56:22Z agent.

### 2026-12-02T18:54:30Z alex
Resolved: S-0054 was accepted
