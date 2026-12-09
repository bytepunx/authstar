---
id: TH-0165
title: "Plan for S-0094: move the resolver setting out of clients/rust/.cargo, three tasks in three layers"
anchor:
  path: wip/kanban/stories/S-0094-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md
  item: S-0094
status: resolved
participants: [planner-S-0094, alex, bytepunx]
created: 2026-12-06T07:26:17Z
updated: 2026-12-09T00:05:52Z
---

# TH-0165 Plan for S-0094: move the resolver setting out of clients/rust/.cargo, three tasks in three layers

On wip/kanban/stories/S-0094-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md.

## Entries

### 2026-12-06T07:26:17Z planner-S-0094
S-0094 is planned: three tasks in three layers, touches predicted, a forecast of 1h30m, and a cost of delay of 25 USD a week.

## Tasks and layers

| Layer | Task | Waits for | Touches |
| --- | --- | --- | --- |
| 1 | T-0395 Find which layer holds a write or rm under a .cargo folder, and propose the fix on a thread on S-0094 | none | none |
| 2 | T-0397 Move clients/rust's MSRV-aware resolver setting out of its .cargo folder into the environment cargo runs in | T-0395, whose answered thread chooses the option | `clients/rust/.cargo/config.toml`, `scripts/test.sh`, `scripts/install.sh`, `scripts/README.md`, `.github/workflows/ci.yml`, `design/tech/tech-stack.md` |
| 3 | T-0399 The 1.78 floor still resolves with the setting moved, and I-0063 is closed naming the fix | T-0397, whose change it checks | `design/issues/I-0063-…md`, `design/issues/summary.md` |

## Assumptions

- The fix is to move cargo's `incompatible-rust-versions = "fallback"` into the environment (`CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback`) where cargo runs for `clients/rust`, and delete `clients/rust/.cargo/config.toml`, the repository's only `.cargo` folder. Then no agent has a `.cargo` path to edit. T-0395 confirms the layer first and asks you to choose on its own thread; an allow rule in `.claude/settings.json` or raising it with flai or Claude Code are the alternatives it lists.
- `resolver = "3"` in `Cargo.toml` is ruled out: Rust 1.78, the crate's floor, cannot parse it.
- A committed test that reproduces I-0063 does not fit, since the hold is the harness's. T-0397's `git ls-files` check and T-0399's container runs stand in for it.
- Forecast raised from flai's 4m to 1h30m: flai counted size 2 and no touches, leaving out the reproduction, the thread round trip, and the container runs.
- Cost of delay 25 USD a week stands, from your 10m-per-cycle input.

Nothing to split, merge, or drop. No `after` on another story.

### 2026-12-07T01:32:50Z alex
Plan accepted as written; finalized and moved to ready.

### 2026-12-09T00:05:52Z bytepunx
Resolved: S-0094 was accepted
