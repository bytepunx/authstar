---
id: T-0251
type: task
nature: feature
title: portcullis/TESTING.md lists 011a as implemented with no part deferred, and Story 011a is marked implemented
status: backlog
parent: S-0059
owner: bytepunx
created: 2026-11-28T04:48:12Z
updated: 2026-11-28T04:48:12Z
transitions: []
stream: S-0059
tags: [portcullis, docs]
touches: [portcullis/TESTING.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md]
---
# T-0251 portcullis/TESTING.md lists 011a as implemented with no part deferred, and Story 011a is marked implemented

## Work

In `portcullis/TESTING.md`, make the 011a row of the coverage table say Full, naming the tests S-0055, S-0056, and S-0057 wrote, and remove 011a from the deferred stories' heading and paragraph. In Story 011a's design document, set `status` and the **Status** line to implemented, tick the criteria the three stories delivered, and bump `updated`.

This task waits for none: it is the first layer, beside the guide.

## Done when

- No part of 011a is listed as deferred in `portcullis/TESTING.md`
- 011a reads as implemented, its criteria matching the tests that cover them
- `flai check --strict` and the markdown lint pass

## Notes
