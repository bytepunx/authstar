---
id: T-0278
type: task
nature: feature
title: The guide says an idle or forced close drops the connection with no WebSocket close frame, so a client sees 1006
status: done
parent: S-0059
owner: alex
created: 2026-11-28T23:35:17Z
updated: 2026-11-28T23:35:38Z
transitions:
  - to: ready
    at: 2026-11-28T23:35:34Z
    by: agent-S-0059
  - to: in-progress
    at: 2026-11-28T23:35:34Z
    by: agent-S-0059
  - to: done
    at: 2026-11-28T23:35:38Z
    by: agent-S-0059
stream: S-0059
tags: []
touches: [docs/developers/index.md, portcullis/TESTING.md]
after: [T-0250, T-0276]
usage:
  source: log
  seconds: 4
  estimated: true
  priced_by: harness
  models: []
---

# T-0278 The guide says an idle or forced close drops the connection with no WebSocket close frame, so a client sees 1006

## Work

TH-0121's review finding. In `docs/developers/index.md` § "What portcullis closes", say that portcullis writes no WebSocket frame of its own: on an idle timeout, a read or write failure, or the grace running out, it drops both TCP connections with no close frame, so a browser sees `CloseEvent.code` 1006 with `wasClean` false and an upstream's library a reset or an unexpected end of stream. Say the one case that differs: a close frame either side sends is relayed like any bytes, and the other side sees a normal close. In `portcullis/TESTING.md`, name the test that shows the client gets no close frame on an idle close. Waits for T-0250, which wrote the guide, and T-0276, which last changed `TESTING.md`.

## Done when

- The section says how each close looks to the client and to the upstream, with the relayed close frame as the exception.
- `portcullis/TESTING.md`'s idle-timeout row says the test shows no close frame reaches the client.

## Notes
