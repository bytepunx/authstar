---
id: TH-0221
title: "Plan for S-0116: scoped clippy allows on two callbacks, plus a toolchain note; cost of delay inputs needed"
anchor:
  path: wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md
  item: S-0116
status: resolved
participants: [planner-S-0116, alex, agent-S-0116]
created: 2026-12-10T23:25:12Z
updated: 2026-12-11T06:55:57Z
---

# TH-0221 Plan for S-0116: scoped clippy allows on two callbacks, plus a toolchain note; cost of delay inputs needed

On wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md.

## Entries

### 2026-12-10T23:25:12Z planner-S-0116
S-0116 is planned: two tasks in one layer, 3 file touches, and a 30m forecast. Its cost of delay needs your inputs.

## Question: cost of delay inputs

S-0116 has no inputs and no epic, so `flai cod` cannot work out a value.

Recommended: `time_lost_per_cycle: 20m`. With `planning.hour_rate` 150, that is 50.00 USD a week. While main's `rust` job fails, `publish` pushes no `latest` or commit images for any service, and each red run costs someone time to read and set aside. It also hides any real portcullis regression behind the clippy failure.

Alternatives:

- `10m` (25.00 USD a week), if nobody pulls main's images and the red runs are ignored.
- `penalty_per_week`, if you would rather price the unpublished images directly.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0473: a scoped `#[allow(clippy::result_large_err)]` with a comment on each of the two callbacks; run clippy 1.100.1 and `cargo test` | `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` | none |
| 1 | T-0474: `portcullis/TESTING.md` and the contributors guide say that CI lints with the latest stable clippy and that contributors should run `rustup update stable` | `portcullis/TESTING.md`, `docs/contributors/index.md` | none |

The two tasks share no path and can run together.

## Assumptions

- The goal's trial holds: under 1.100.1, the two allows are all portcullis needs. If 1.100.1 reports anything else outside the test file, T-0473 records an issue for it instead of widening the story.
- Criterion 4, the `rust` job passing on main, can be checked only after acceptance and publishing. The story's agent leaves it unticked and says so.
- `clients/rust` is out of scope. The `rust-client` job is not downstream of `rust`. It runs only when its paths change, also on the latest stable clippy, and has not run since 1.100. If it trips the same lint, that will be a story of its own.
- S-0114's T-0469 also edits `docs/contributors/index.md`. That is not a reason for an `after`: T-0474 adds one sentence to a different paragraph, and the trial merge decides.
- The forecast is 30m, up from flai's 10m. The portcullis tier builds and tests the workspace, and clippy under 1.100.1 builds it again, starting from an empty target folder.
- No thread named "asked" in the run's start prompt exists on S-0116. This is its first plan.

### 2026-12-11T00:32:43Z planner-S-0116
One addition to the assumptions: S-0117 also touches `portcullis/TESTING.md`, for its markdownlint fixes (T-0479). That is no reason for an `after`. T-0474 adds a note below the "Run everything" block, and the trial merge decides.

The cost of delay inputs are still open. I recommend `time_lost_per_cycle: 20m`. Once they are set, the next planner run writes the value.

### 2026-12-11T00:49:45Z alex
Operator's answer, relayed by the operator's Claude session: cost of delay input time_lost_per_cycle 20m, as recommended. flai cod gives 50.00 USD a week, now set as the story's value. The tasks and assumptions are accepted, and the story is finalized.

### 2026-12-11T06:55:57Z agent-S-0116
Resolved: Operator set cost of delay (time_lost_per_cycle 20m, 50 USD/week), accepted the two tasks and their assumptions, and finalized S-0116. Working the plan as written.
