---
id: T-0520
type: task
nature: feature
title: clients/README.md says how a language is added, and the client tiers and CI filters run on clients/conformance changes
status: done
parent: S-0127
owner: bytepunx
created: 2026-12-16T05:57:44Z
updated: 2026-12-16T07:06:20Z
transitions:
  - to: ready
    at: 2026-12-16T07:03:53Z
    by: agent-S-0127
  - to: in-progress
    at: 2026-12-16T07:03:53Z
    by: agent-S-0127
  - to: done
    at: 2026-12-16T07:06:20Z
    by: agent-S-0127
stream: S-0127
tags: [clients, documentation, ci]
touches: [clients/README.md, system-flow.yaml, ".github/workflows/ci.yml"]
after: [T-0517, T-0518, T-0519]
usage:
  source: log
  seconds: 147
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 28
      output: 9806
      cache_read: 2143530
      cache_write: 39668
      cost: 0.8827
---
# T-0520 clients/README.md says how a language is added, and the client tiers and CI filters run on clients/conformance changes

## Work

Add a section to `clients/README.md` on adding a language, as the story's last criterion lists: its directory under `clients/`, its sub-project in `system-flow.yaml` and its test tier calling `scripts/test.sh clients/<lang>`, which runs the toolchain through `scripts/run-in-image.sh` in a pinned image; its CI job, on its declared minimum version and the latest; passing every vector in `clients/conformance`; its release-please entry and publish workflow, with the registry's one-time setup listed in `docs/operators/index.md` as the operator's step; and the documents to update. Link the contract in `clients/conformance/README.md` from the section "What this validates".

Add `clients/conformance/**` to the paths of the `typescript` and `authstar-client` tiers in `system-flow.yaml`, and to the change filters in `.github/workflows/ci.yml` that start the TypeScript and Rust client jobs.

It waits for T-0517, whose script the section names and which writes `system-flow.yaml` too, and for T-0518 and T-0519, whose tests the tier paths run.

## Done when

- A change to `clients/conformance/vectors.json` alone selects the `typescript` and `authstar-client` tiers in `flai test`.
- `flai check --strict` and the markdown tier pass.

## Notes
