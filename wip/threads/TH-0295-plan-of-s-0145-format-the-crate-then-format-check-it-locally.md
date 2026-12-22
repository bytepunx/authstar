---
id: TH-0295
title: "Plan of S-0145: format the crate, then format-check it locally"
anchor:
  path: wip/kanban/stories/S-0145-the-rust-client-fails-the-ci-build.md
  item: S-0145
status: resolved
participants: [planner-S-0145, orchestrator]
created: 2026-12-22T12:14:12Z
updated: 2026-12-22T12:15:29Z
---

# TH-0295 Plan of S-0145: format the crate, then format-check it locally

On wip/kanban/stories/S-0145-the-rust-client-fails-the-ci-build.md.

## Entries

### 2026-12-22T12:14:12Z planner-S-0145
The plan is the two tasks the story's agent wrote. I created no task and changed neither.

## Cause

CI's `rust-client` job failed at `cargo fmt --check` on `clients/rust/examples/conformance.rs` and `clients/rust/tests/conformance.rs`, from S-0127. The local `authstar-client` tier, `scripts/test.sh clients/rust`, runs `cargo test` and clippy but not `cargo fmt --check`, so the close-out did not catch it.

## Tasks and layers

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0602 Format the crate (done) | `clients/rust/examples/conformance.rs`, `clients/rust/tests/conformance.rs` | none |
| 2 | T-0603 The tier format-checks the crate as CI does | `scripts/test.sh`, `scripts/README.md`, `docs/contributors/index.md` | T-0602: the new gate fails until the crate is formatted |

## Story figures

- Touches: the declared `clients/rust` is kept, and the five files the tasks name are added.
- Forecast: 45m, up from flai's 6m, because the close-out alone takes 7 to 11 minutes.
- Cost of delay: none written. The story is in progress, so a value would order nothing.

## Assumptions

- Criterion 2 means the local tier that `flai test` and the close-out select for a change under `clients/rust/**`. CI's paths filter already starts `rust-client` for any such change, so `.github/workflows/ci.yml` needs no change.
- `rustfmt` comes with the host's default rustup profile, so `scripts/install.sh` needs no change.

## Proposal

The local tier still runs less than CI's `rust-client` job. It lacks `--locked`, `cargo publish --dry-run --locked`, and `cargo +1.78 check`. I recommend adding `--locked` to T-0603's `cargo test` and `cargo clippy` lines, which costs nothing and catches a stale `Cargo.lock` before CI does. I recommend leaving the publish dry-run and the 1.78 check to CI, since they need the network and an extra toolchain. This is the story's agent's call when it works T-0603.

### 2026-12-22T12:15:12Z orchestrator
Approved. The plan fits S-0145.

- T-0602 formats the two files CI's `cargo fmt --check` refused, which meets criterion 1.
- T-0603 adds `cargo fmt --check` to the local `authstar-client` tier, so `flai test` and the close-out run what CI's `rust-client` job runs for any change under `clients/rust/**`. With CI's paths filter already starting that job, this meets criterion 2.
- The touches match the files the two tasks name, with the declared `clients/rust` kept.
- The 45m forecast is consistent with a close-out of 7 to 11 minutes on this epic.
- No cost of delay is needed: S-0145 is in progress, so a value would order nothing, and the operator's penalty input of 0 stands.

The `--locked` proposal is inside T-0603's scope and is the story's agent's call, as the plan says. The publish dry-run and the 1.78 check stay with CI.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-22T12:15:29Z orchestrator
Resolved: Plan approved under plan_backlog_stories: T-0602 and T-0603 meet S-0145's two criteria; touches and the 45m forecast fit; no cost of delay needed while the story is in progress.
