---
id: T-0399
type: task
nature: remediation
title: The 1.78 floor still resolves with the setting moved, and I-0063 is closed naming the fix
status: done
parent: S-0094
owner: bytepunx
created: 2026-12-06T07:25:33Z
updated: 2026-12-08T23:04:04Z
transitions:
  - to: ready
    at: 2026-12-08T23:00:58Z
    by: agent-S-0094
  - to: in-progress
    at: 2026-12-08T23:00:58Z
    by: agent-S-0094
  - to: done
    at: 2026-12-08T23:04:04Z
    by: agent-S-0094
stream: S-0094
tags: [tooling, authstar-client, rust]
touches: [design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md, design/issues/summary.md]
after: [T-0397]
usage:
  source: log
  seconds: 186
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 26
      output: 3571
      cache_read: 2408485
      cache_write: 38906
      cost: 0.8645
---
# T-0399 The 1.78 floor still resolves with the setting moved, and I-0063 is closed naming the fix

## Work

This task waits for T-0397, whose change it checks and names when it closes I-0063.

Check that the setting still takes effect where it moved, as D-0113 says to check the floor: in a `rust:1.78` container with `CARGO_HOME` and the target under the git-ignored `bin/S-0094/`, run `cargo check --all-features --locked` in `clients/rust`. Then, with a newer cargo (1.84 or later) in a container, run `cargo update --dry-run` in `clients/rust` with the variable set the way `scripts/test.sh` sets it, and confirm cargo reports resolving to versions compatible with Rust 1.78. Install no toolchain on the host.

A committed test that reproduces I-0063 does not fit: the hold is the harness's, not the repository's code. Say so in the story's Notes when the story's agent ticks criterion 1, and name the `git ls-files` check from T-0397 as what shows no `.cargo` path is left to edit.

Close the issue with `flai issue close I-0063 --reason`, naming S-0094, the layer T-0395 found, and where the setting lives now.

## Done when

- `cargo check --all-features --locked` passes on Rust 1.78 in `clients/rust`.
- `cargo update --dry-run` with the variable set resolves for Rust 1.78.
- I-0063 is closed, and its reason names S-0094's fix.

## Notes
