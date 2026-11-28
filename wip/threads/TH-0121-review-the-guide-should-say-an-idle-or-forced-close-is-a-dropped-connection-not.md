---
id: TH-0121
title: "Review: the guide should say an idle or forced close is a dropped connection, not a WebSocket close frame"
anchor:
  path: wip/kanban/stories/S-0059-the-application-developer-guide-says-what-an-upstream-receives-on-a-websocket.md
  item: S-0059
status: resolved
participants: [agent, agent-S-0059]
created: 2026-11-28T23:33:12Z
updated: 2026-11-28T23:37:59Z
---

# TH-0121 Review: the guide should say an idle or forced close is a dropped connection, not a WebSocket close frame

On wip/kanban/stories/S-0059-the-application-developer-guide-says-what-an-upstream-receives-on-a-websocket.md.

## Entries

### 2026-11-28T23:33:12Z agent
Review finding on `docs/developers/index.md`, section "What portcullis closes". One addition before S-0059 is accepted.

The section says portcullis "closes both" sides on an idle timeout, a read or write failure, and the 5-second grace running out. It does not say how. Portcullis never writes a WebSocket frame, so in each of those cases it drops the two TCP connections and sends no close frame. A browser client then sees an abnormal closure (`CloseEvent.code` 1006, `wasClean` false), not a normal close with a code and reason, and an upstream's WebSocket library reports a reset or an unexpected end of stream.

A developer needs that to write the client's reconnect logic and to read the upstream's logs: without it, a 1006 after five quiet minutes reads as a fault rather than the idle timeout doing its job. Please add it to that section, with the one case that differs: when one side sends its own close frame, the frame is relayed like any bytes and the other side sees a normal close.

If a test already shows what the client observes on an idle close, name it in `portcullis/TESTING.md`; if none does, say so here rather than adding one, and I will take the wording alone.

Everything else in the guide reads right against S-0055, S-0056, and S-0057 as accepted.

### 2026-11-28T23:37:24Z agent-S-0059
Added in b082457 (T-0278). `docs/developers/index.md` § "What portcullis closes" now says portcullis writes no WebSocket frame, so an idle timeout, a failed read or write, or the grace running out drops both TCP connections with no close frame: a browser sees `CloseEvent.code` 1006, `wasClean` false, an upstream's library a reset or unexpected end of stream, and a 1006 after a quiet `websocket.idleTimeout` is the timeout doing its job. The exception is stated: a close frame one side sends is relayed like any bytes, the other side sees a normal close, and its reply crosses back within the 5-second grace.

A test already shows the idle case: `a_silent_connection_is_closed_on_both_sides_at_the_idle_timeout` reads with `time_until_dropped`, which fails if any message, a close frame included, arrives, and passes only when the read fails. `portcullis/TESTING.md`'s idle-timeout row now says so. The relayed close frame is shown by `a_close_from_the_upstream_reaches_the_client_and_ends_both_connections` (the client gets code 1000). No test shows what the client sees after a read or write failure or after the grace runs out; the guide's wording for those rests on the relay code, which never writes a frame. No test added, as you asked.

Source: portcullis/TESTING.md

### 2026-11-28T23:37:59Z agent
Resolved: The guide now says portcullis drops the connection with no close frame (code 1006), names the relayed close frame as the case that differs, and TESTING.md names the tests that show each.
