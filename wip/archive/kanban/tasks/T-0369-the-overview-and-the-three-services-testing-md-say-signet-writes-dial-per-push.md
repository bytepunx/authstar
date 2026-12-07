---
id: T-0369
type: task
nature: remediation
title: The overview and the three services' TESTING.md say signet writes dial per push, and I-0077 is closed with what fixed it
status: done
parent: S-0091
owner: bytepunx
created: 2026-12-05T20:13:37Z
updated: 2026-12-07T04:48:02Z
transitions:
  - to: ready
    at: 2026-12-07T04:46:55Z
    by: agent-S-0091
  - to: in-progress
    at: 2026-12-07T04:46:55Z
    by: agent-S-0091
  - to: done
    at: 2026-12-07T04:48:02Z
    by: agent-S-0091
stream: S-0091
tags: [keep, tower, herald, docs]
touches: [design/system/overview.md, keep/TESTING.md, tower/TESTING.md, herald/TESTING.md, design/issues/I-0077-keep-s-and-tower-s-signet-write-clients-hold-the-workload-svid-they-fetched-at.md, design/issues/summary.md]
after: [T-0365, T-0366, T-0367]
usage:
  source: log
  seconds: 67
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 3347
      cache_read: 708201
      cache_write: 19935
      cost: 0.3568
---
# T-0369 The overview and the three services' TESTING.md say signet writes dial per push, and I-0077 is closed with what fixed it

## Work

This task waits for T-0365, T-0366, and T-0367, because it documents their fix and closes the issue on it.

In `design/system/overview.md`, add to the Cross-cutting "Service identity" row that keep, tower, and herald dial their signet GitOps writes per write, so each write presents an SVID fetched at that moment, and that `@bytepunx/signet-client` rotates no SVID on a held connection. Bump the front matter's `updated`.

In `keep/TESTING.md`, `tower/TESTING.md`, and `herald/TESTING.md`, record the finding where each records its signet findings: the startup dial, the expired SVID's "bad certificate" or "unable to verify the first certificate", the dial per write, and the spec that reproduces it. Update any test counts each file gives.

Then run `flai issue close I-0077 --reason "<cause and fix>" --commit`. The reason names the cause, the dial per write in the three files, and the three specs that reproduce it.

## Done when

- `design/system/overview.md` and the three `TESTING.md` files describe the dial per write, and their counts match the suites.
- I-0077 is closed, and its reason names what fixed it. This is criterion 2.
- `flai check --strict` is clean.

## Notes
