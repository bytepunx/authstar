---
id: T-0240
type: task
nature: feature
title: Story 011a and portcullis/TESTING.md state the handshake's origin rule and its refusals
status: done
parent: S-0056
owner: bytepunx
created: 2026-11-28T04:46:53Z
updated: 2026-11-28T05:13:29Z
transitions:
  - to: ready
    at: 2026-11-28T05:10:55Z
    by: agent-S-0056
  - to: in-progress
    at: 2026-11-28T05:10:55Z
    by: agent-S-0056
  - to: done
    at: 2026-11-28T05:13:29Z
    by: agent-S-0056
stream: S-0056
tags: [portcullis, docs]
touches: [design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, design/stories/proxy/019-cors.md, portcullis/TESTING.md]
after: [T-0239]
usage:
  source: log
  seconds: 154
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 5764
      cache_read: 1324191
      cache_write: 30684
      cost: 0.6089
---
# T-0240 Story 011a and portcullis/TESTING.md state the handshake's origin rule and its refusals

## Work

In Story 011a's design document, rewrite the `Origin` criterion to the rule built: which origins pass (`cors.origin` and the application's own), that a foreign one is answered `403` before the gate, and that a handshake with no `Origin` passes to the gate. Add a line to Story 019 saying an upgrade request is the one case where CORS refuses rather than only adds headers. In `portcullis/TESTING.md`, list the origin check and the handshake refusals with their tests, and bump the counts.

Waits for T-0239, so the tests it names exist.

## Done when

- 011a, 019, and `portcullis/TESTING.md` describe the rule and tests as built, with `updated` bumped in each design document's front matter
- `flai check --strict` and the markdown lint pass

## Notes
