---
id: T-0474
type: task
nature: remediation
title: Say in portcullis's TESTING.md and the contributors guide that CI lints with the latest stable clippy
status: done
parent: S-0116
owner: bytepunx
created: 2026-12-10T23:24:57Z
updated: 2026-12-11T07:01:07Z
transitions:
  - to: ready
    at: 2026-12-11T06:55:54Z
    by: agent-S-0116
  - to: in-progress
    at: 2026-12-11T06:55:54Z
    by: agent-S-0116
  - to: done
    at: 2026-12-11T07:01:07Z
    by: agent-S-0116
stream: S-0116
tags: [portcullis, docs]
touches: [portcullis/TESTING.md, docs/contributors/index.md]
usage:
  source: log
  seconds: 313
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 8
      output: 1375
      cache_read: 635811
      cache_write: 20340
      cost: 0.3162
---
# T-0474 Say in portcullis's TESTING.md and the contributors guide that CI lints with the latest stable clippy

## Work

In `portcullis/TESTING.md`, below the "Run everything" block, say that CI's `rust` job lints with the latest stable clippy (`dtolnay/rust-toolchain@stable`), so a lint new in a stable release fails main even when an older local toolchain passes, and that contributors keep their stable toolchain current with `rustup update stable` before running clippy.

In `docs/contributors/index.md`, in the paragraph on `.github/workflows/ci.yml`, add one sentence saying the same for both Rust jobs, portcullis and `clients/rust`, and link to `portcullis/TESTING.md` for the detail rather than repeating it.

Waits for nothing: it changes only documents, and the code task changes another file.

## Done when

- [ ] `portcullis/TESTING.md` names the latest stable clippy in CI and `rustup update stable`.
- [ ] `docs/contributors/index.md` says it in one sentence with a relative link to `portcullis/TESTING.md`.
- [ ] The markdown lint and `flai check --strict` pass on both files.

## Notes

S-0114's T-0469 also edits `docs/contributors/index.md`, in its install and test paragraphs. This task adds one sentence to the CI paragraph, so a sync should merge cleanly; settle any conflict with S-0114's agent.
