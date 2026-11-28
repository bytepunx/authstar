---
id: T-0242
type: task
nature: feature
title: An ADR records what portcullis does to an open WebSocket when its session ends, as TH-0105 decided
status: backlog
parent: S-0057
owner: bytepunx
created: 2026-11-28T04:47:16Z
updated: 2026-11-28T04:47:16Z
transitions: []
stream: S-0057
tags: [portcullis, docs]
touches: [design/adrs/0115-an-open-websocket-outlives-its-session-and-its-upstream-renews-over-http.md, design/adrs/README.md]
---
# T-0242 An ADR records what portcullis does to an open WebSocket when its session ends, as TH-0105 decided

## Work

Write an ADR with `flai adr new` recording the answer on TH-0105: whether portcullis closes an open WebSocket when the session JWT of its handshake expires or the user logs out, and what an upstream must do instead to learn that its user lost access (on the recommended answer: require its client to renew over HTTP at an interval and close a connection whose renewal fails). Give the context (011a's auth-once design, Story 016's logout that invalidates no session JWT, spotter's need), the options weighed on TH-0105, and the consequences for upstreams. Index it in `design/adrs/README.md`. The file name in touches assumes ADR number 0115 and the recommended answer; correct the touch with `flai touches` to the path `flai adr new` writes.

This task waits for none: it is the first layer, beside the config task.

## Done when

- The ADR states the TH-0105 decision and is indexed in `design/adrs/README.md`
- `flai check --strict` and the markdown lint pass

## Notes
