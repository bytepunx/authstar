---
id: S-0094
type: story
nature: improvement
title: A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval
status: done
owner: bytepunx
created: 2026-12-05T23:39:35Z
updated: 2026-12-09T00:05:52Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:50Z
    by: alex
  - to: in-progress
    at: 2026-12-08T05:40:34Z
    by: agent-S-0094
  - to: review
    at: 2026-12-08T23:12:26Z
    by: agent-S-0094
  - to: in-progress
    at: 2026-12-08T23:20:19Z
    by: flai
  - to: review
    at: 2026-12-08T23:26:54Z
    by: agent-S-0094
  - to: in-progress
    at: 2026-12-08T23:37:08Z
    by: flai
  - to: review
    at: 2026-12-08T23:51:51Z
    by: agent-S-0094
  - to: done
    at: 2026-12-09T00:05:52Z
    by: bytepunx
blocked:
  - from: 2026-12-08T05:41:53Z
    until: 2026-12-08T22:59:02Z
    reason: awaiting the operator on TH-0190
tags: []
topics: [tooling, rust, authstar-client]
touches: [clients/rust/.cargo/config.toml, scripts/test.sh, scripts/install.sh, scripts/README.md, ".github/workflows/ci.yml", design/tech/tech-stack.md, design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2170
  priced_by: harness
  turns:
    - day: 2026-12-08
      ceremony: 2
      hand_edits: 1
      work: 112
  models:
    - model: claude-opus-5-5
      input: 250
      output: 34130
      cache_read: 23019058
      cache_write: 371846
      cost: 8.2622
  strategic:
    - kind: planner
      seconds: 10
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 20
          output: 2292
          cache_read: 959447
          cache_write: 12835
          cost: 0.4902
    - kind: orchestrator
      seconds: 123
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 89
          output: 622
          cache_read: 2636525
          cache_write: 342854
          cost: 3.1916
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-05T23:39:35Z
  value: 25
  by: planner-S-0094
  at: 2026-12-06T07:26:06Z
forecast:
  duration: 1h30m
  delivery: 2026-12-08T20:09:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0092 and S-0101."
  by: flai
  at: 2026-12-08T05:30:03Z
finalized:
  by: alex
  at: 2026-12-07T01:32:50Z
---
# S-0094 A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval

## Goal

This story remediates [I-0063](../../../design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md), "A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0063 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0063 is closed with `flai issue close I-0063 --reason` saying what fixed it

## Tasks
- T-0395 Find which layer holds a write or rm under a .cargo folder, and propose the fix on a thread on S-0094
- T-0397 Move clients/rust's MSRV-aware resolver setting out of its .cargo folder into the environment cargo runs in
- T-0399 The 1.78 floor still resolves with the setting moved, and I-0063 is closed naming the fix

## Notes

Cost of delay inputs set by flai from I-0063. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-29T14:01:01Z, 6.4 days before this story; under one cycle counts as one).

### Planning

The only `.cargo` folder in the repository is `clients/rust/.cargo/`, holding `config.toml`, which S-0054 added for cargo's MSRV-aware resolver (`[resolver] incompatible-rust-versions = "fallback"`). TH-0127 shows the hold: flai relayed Claude Code's protected-path request for the Write to the operator. The plan assumes the fix is option 1 of T-0395's thread: move the setting into the environment cargo runs in (`CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback`) and delete the folder, so no agent has a `.cargo` path to edit. `resolver = "3"` in `Cargo.toml` would need no folder, but Rust 1.78, the crate's floor, cannot parse it. If the operator picks an allow rule instead, the story's agent adds `.claude/settings.json` to the touches and drops the script and CI paths.

Touches, and where each came from:

| Path | Source | Why |
| --- | --- | --- |
| `clients/rust/.cargo/config.toml` | design | The file I-0063's instance names; deleted by T-0397. |
| `scripts/test.sh` | layout | Runs `cargo test` and clippy in `clients/rust`; gets the variable. |
| `scripts/install.sh` | layout | Runs `cargo fetch` in `clients/rust`; gets the variable. |
| `scripts/README.md` | layout | Describes `test.sh` and `install.sh`. |
| `.github/workflows/ci.yml` | design | The `rust-client` job checks the 1.78 floor with `--locked` (D-0113's paths). |
| `design/tech/tech-stack.md` | design | § authstar-client names `clients/rust/.cargo/config.toml` as the setting's home. |
| `design/issues/I-0063-…md`, `design/issues/summary.md` | design | Closing I-0063 (criterion 2) writes both. |

`flai touches suggest S-0094` from the first path and `.claude/settings.json` found 3 of 985 commits and no co-changed file, so no touch came from co-change. No folder touch is kept. The story names no `after`.

Figures:

- Forecast: flai gave 4m, from 107 s per unit of size over 13 done improvement stories, times size 2, with 0 touches counted. That leaves out the reproduction, the thread round trip, and two container cargo runs. Set to 1h30m; delivery moved from 14:19Z to 16:00Z by the same difference.
- Cost of delay: 25.00 USD a week, as `flai cod` worked out from the operator's input of 10m per 168h cycle at 150 USD an hour. It stands: one occurrence in I-0063, and no input changed.

Tasks and layers:

1. T-0395 (research): find the layer that holds the Write and the `rm`, and propose the fix on a thread on S-0094. No file touch.
2. T-0397, after T-0395: move the setting into `scripts/test.sh`, `scripts/install.sh`, and CI, delete the `.cargo` folder, update the docs. Waits because the operator's answer chooses what it builds.
3. T-0399, after T-0397: check the 1.78 floor in a container as D-0113 says, and close I-0063.

### Verification

- Criterion 1: no committed test reproduces I-0063. The hold is Claude Code's built-in protected-path check (TH-0190), not the repository's code. Instead, `git ls-files | grep -c '\.cargo/'` gives 0 on story/S-0094, so no `.cargo` path is left for an agent to edit.
- The setting still takes effect where it moved. In `rust:1.78`, `cargo check --all-features --locked` passes in `clients/rust`. With cargo 1.90, `cargo update --dry-run` under `CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback` locks 36 packages "to latest Rust 1.78 compatible versions"; under `allow` it locks 95. `flai test` on `clients/rust/Cargo.toml` (the authstar-client tier) passes.
- 2026-12-08T23:20:19Z: moved to in-progress: flai serve's checks of S-0094 against its kluster namespace ended failed, at the check golden-path, at commit bb5296f1832d
- 2026-12-08T23:37:08Z: moved to in-progress: rebase and resolve job S-0094-20261208T233707Z: the rebase of story/S-0094 onto main stopped on conflicts in scripts/README.md, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0094
