---
id: S-0145
type: story
nature: feature
title: The rust client fails the CI build
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-22T12:10:42Z
updated: 2026-12-23T03:44:31Z
transitions:
  - to: ready
    at: 2026-12-22T12:10:43Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-22T12:10:51Z
    by: agent-S-0145
  - to: review
    at: 2026-12-22T12:46:15Z
    by: agent-S-0145
  - to: validate
    at: 2026-12-22T12:57:35Z
    by: flai
  - to: in-progress
    at: 2026-12-22T12:57:45Z
    by: flai
  - to: review
    at: 2026-12-22T13:05:20Z
    by: agent-S-0145
  - to: validate
    at: 2026-12-23T03:38:04Z
    by: flai
  - to: done
    at: 2026-12-23T03:44:31Z
    by: bytepunx
tags: []
touches: [clients/rust, clients/rust/examples/conformance.rs, clients/rust/tests/conformance.rs, scripts/test.sh, scripts/README.md, docs/contributors/index.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md, design/issues/I-0116-portcullis-s-authstar-config-test-a-change-made-while-the-watch-was-closed-logs.md, design/issues/I-0127-a-client-tier-run-through-run-in-image-sh-fails-its-close-out-on-one-host-dns.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2594
  priced_by: harness
  turns:
    - day: 2026-12-22
      ceremony: 4
      work: 85
  models:
    - model: claude-opus-5-5
      input: 192
      output: 31835
      cache_read: 14525019
      cache_write: 199550
      cost: 5.1389
  strategic:
    - kind: planner
      seconds: 214
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 38
          output: 10797
          cache_read: 1683517
          cache_write: 113100
          cost: 1.4576
    - kind: orchestrator
      seconds: 65
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 21
          output: 169
          cache_read: 685705
          cache_write: 168855
          cost: 0.941
cost_of_delay:
  inputs:
    penalty_per_week: 0
    by: bytepunx
    at: 2026-12-22T12:10:42Z
forecast:
  duration: 45m
  delivery: 2026-12-22T12:56:00Z
  basis: "Two small remediation tasks, one already done, plus a close-out that ran 7 to 11 minutes on this epic's recent stories; flai's 6m covers the edit alone."
  by: planner-S-0145
  at: 2026-12-22T12:14:02Z
---
# S-0145 The rust client fails the CI build

## Goal

See [the log of the failed build](https://github.com/bytepunx/authstar/actions/runs/51048327392/job/157613884593).

## Acceptance criteria
- [x] Fix the error in the build
- [x] Ensure that when the rust client has changes, a build and test run

## Tasks
- T-0602 Format the authstar-client crate so CI's cargo fmt --check passes
- T-0603 The authstar-client test tier format-checks the crate as CI does

## Notes

### Planning

The failed job is CI's `rust-client`, on main at 9c455b7b. It failed at `cargo fmt --check` on `clients/rust/examples/conformance.rs` and `clients/rust/tests/conformance.rs`, both written by S-0127. Its test and clippy steps passed. The local `authstar-client` tier, `scripts/test.sh clients/rust`, runs `cargo test` and clippy but no format check, so the close-out passed what CI refused.

Touches:

| Touch | Source | Why |
|-------|--------|-----|
| `clients/rust` | declared | Kept as the operator declared it. The folder stays because the story is about the whole crate; flai narrows the claim to the files the tasks name. |
| `clients/rust/examples/conformance.rs` | design (CI log) | Unformatted; T-0602 |
| `clients/rust/tests/conformance.rs` | design (CI log) | Unformatted; T-0602 |
| `scripts/test.sh` | layout | The `clients/rust` branch gains `cargo fmt --check`; T-0603 |
| `scripts/README.md` | layout | Describes what `test.sh` runs for `clients/rust`; T-0603 |
| `docs/contributors/index.md` | layout | Describes `make test` and `scripts/test.sh clients/rust`; T-0603 |

Co-change (`flai touches suggest`) found nothing changed with `clients/rust` often enough to add: each candidate was in one commit of 12.

The CI paths filter already starts `rust-client` for any change under `clients/rust/**`. `.github/workflows/ci.yml` stays out of the touches: no task changes it, and T-0603 makes its comment "as scripts/test.sh runs it" true.

Forecast: 45m, up from flai's 6m. flai sized it at 3 units times 111 s. The close-out alone ran 7 to 11 minutes on this epic's recent stories, and the story may also deploy its kluster namespace. Delivery counts from the start, 2026-12-22T12:11Z.

Cost of delay: none written. The story is under way, in progress since 2026-12-22T12:10:51Z, so a value would order nothing. The operator's input, a penalty of 0 a week, stands.

No `after`: the story reads nothing another open story writes.
- 2026-12-22T12:57:35Z: moved to validate: approved by bytepunx at 2026-12-22T12:53:00Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
- 2026-12-22T12:57:45Z: moved to in-progress: state job S-0145-20261222T125745Z on entering validate: the rebase stopped on conflicts in scripts/test.sh: the rebase of story/S-0145 onto main stopped on conflicts in scripts/test.sh, which flai aborted, so the branch is as it was; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0145.state.log
- 2026-12-23T03:38:04Z: moved to validate: approved by bytepunx at 2026-12-23T03:38:03Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
