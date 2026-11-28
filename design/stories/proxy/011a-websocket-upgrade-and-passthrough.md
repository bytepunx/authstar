---
title: Story 011a — WebSocket Upgrade and Passthrough
updated: 2026-11-28
status: implemented
---
# Story 011a — WebSocket Upgrade and Passthrough

**Epic:** Reverse Proxy
**Repo:** portcullis
**Status:** Implemented (S-0055, S-0056, S-0057); tests listed in [portcullis/TESTING.md](../../../portcullis/TESTING.md)
**New — not present in `ref-design`**, which explicitly scoped WebSocket support out of its
Story 011. Portcullis is authstar's ingress edge for adopting applications, and real-time
features are common enough that this needs to be in scope, not deferred indefinitely.

---

## Summary

Portcullis proxies WebSocket connections end-to-end: it authenticates the upgrade handshake
exactly like any other request, then switches to transparent bidirectional byte-stream
forwarding between client and upstream for the life of the connection.

---

## Acceptance Criteria

### Handshake

- [x] A request carrying `Connection: Upgrade` and `Upgrade: websocket` is routed through the
      normal auth gate (Story 013) — tenant resolution, session JWT verification, exempt-route
      check, and the enrichment `Allow`/`Deny`/`Unreachable` outcome (ADR 0001/0003) all apply
      to the handshake request exactly as they would to any other HTTP request.
- [x] On a successful, authenticated handshake, portcullis signs one internal token (Story 010)
      and attaches it as `Authorization: Bearer` on the upgrade request forwarded to the
      upstream — the same one-shot pattern as a normal proxied request, not something
      refreshed for the life of the connection.
- [ ] Prefix-based upstream routing (Story 012) applies to the handshake request's path the
      same way it does for any other request.
- [x] `X-Forwarded-For`/`X-Forwarded-Proto`/`X-Forwarded-Host` are set on the forwarded
      handshake request, matching Story 011's behavior for regular requests.
- [x] The `Origin` header on the handshake request is checked in the CORS layer (Story 019),
      before the auth gate and the upstream. A browser sends its cookies on a cross-site
      WebSocket handshake and the protocol has no preflight, so without this check any page
      could open a connection with the user's session (cross-site WebSocket hijacking). The
      rule, for a request with `Connection: upgrade` and `Upgrade: websocket`:
      - an `Origin` in the application's `cors.origin` passes;
      - the application's own origin passes without a `cors` entry: its `server.publicUrl`, or
        `<scheme>://<host>[:<port>]` for a host in its `hosts`, where `<scheme>` is the
        request's `X-Forwarded-Proto`, else `https` (TLS terminates at the edge);
      - any other `Origin`, `null` included, is answered `403` with the gate's generic body
        (`{"error":"Forbidden"}`), no `Access-Control-*` headers, and nothing forwarded;
      - a handshake with no `Origin`, such as a non-browser client's with an API key, goes on
        to the gate, which answers it as any request (Story 013, Story 014).

      This is defence at the edge: an application may keep its own origin check as well.
- [x] If the upstream's response to the handshake is not a successful protocol switch (`101
      Switching Protocols`), portcullis forwards the upstream's actual response and status code
      to the client unchanged — it does not synthesize its own error.

### Passthrough

- [x] Once the upstream returns `101 Switching Protocols`, portcullis stops applying HTTP
      request/response semantics to the connection and forwards raw bytes bidirectionally
      between client and upstream until either side closes.
- [x] No further authentication or authorization check is performed for the life of the
      connection — auth applies once, at handshake time, the same as the internal token's
      one-shot design intent (Story 010).
- [x] Portcullis enforces a configurable **idle timeout**: if no bytes are forwarded in either
      direction for the configured duration, portcullis closes the connection. This is a
      resource-protection measure at the proxy layer, independent of whatever timeout behavior
      (if any) the upstream itself implements. The setting is the application's
      `websocket.idleTimeout`, in whole seconds, default `300`; `0` is refused at startup
      ([Portcullis configuration](../../../docs/operators/portcullis-configuration.md#websocketidletimeout)).
      WebSocket pings and pongs are bytes, so they keep a connection open.
- [x] Either side closing its end of the connection propagates: portcullis closes the
      corresponding end of the other connection rather than leaving a half-open pair.

---

## Explicit Limitation — Session Expiry Mid-Connection

A WebSocket connection is not torn down if the session JWT that authenticated its handshake
expires while the connection is still open — there is no per-message or periodic re-check.
This is a deliberate consequence of authenticating once at handshake time (the same trade-off
Story 016 already accepts for logout not retroactively invalidating an issued session JWT), not
an oversight. An application with a hard requirement to disconnect a session immediately on
expiry or revocation would need its own active-connection tracking; that's out of scope here.

[ADR 0115](../../adrs/0115-an-open-websocket-through-portcullis-outlives-its-session-and-its-upstream.md)
records this as decided on TH-0105. A connection outlives the internal JWT of its handshake, the
session JWT that authenticated it, and the user's logout. Portcullis closes it only when one side
closes it or when it has been silent for `websocket.idleTimeout`. An upstream that must stop
serving a user who lost access has its client renew over HTTP through portcullis at an interval.
When a renewal fails, the upstream closes the connection.

---

## Notes

- The idle timeout is `websocket.idleTimeout`, default `300` seconds, set per application rather
  than per tenant (S-0057). Applications behind one tenant differ in how long their clients stay
  silent.
- Sticky routing / connection affinity across portcullis replicas is not addressed here; each
  WebSocket connection is a single long-lived TCP connection to one portcullis instance for its
  duration, which needs no special handling as long as the upstream connection is also
  established from that same instance (it is, since the handshake and the passthrough happen
  in the same request lifecycle).
