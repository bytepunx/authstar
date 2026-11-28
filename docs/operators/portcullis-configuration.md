---
title: Portcullis configuration
updated: 2026-11-28
status: draft
---

# Portcullis configuration

The installation-wide upstreams portcullis reads from its signet bundle. Portcullis has no other configuration source: it holds one signet scope, `ns/authstar/sa/portcullis`, and reads every setting from that one bundle ([ADR 0014](../../design/adrs/0014-single-bundle-prefixed-tenant-keys.md)). The per-tenant keys (`tenants`, providers, cookies, JWT settings, and signing keys) are described in [Story 001](../../design/stories/proxy/001-configuration-and-secrets.md). This page lists the upstreams and the application settings it documents.

## Upstreams

Each upstream is an object with `address`, a base URL, and `timeout`, in seconds, default `10`. Each one is optional: a bundle without it still parses.

| Bundle key | Service | Used for | Without it |
|------------|---------|----------|------------|
| `webUpstream` | web | Branded pages: `/oauth2/select`, `/_authstar/upgrade`, `/_authstar/link/confirm` ([ADR 0066](../../design/adrs/0066-portcullis-proxies-branded-pages-to-web.md)) | Those routes fall back or answer 502 |
| `towerUpstream` | tower | Claims enrichment and login-time identity resolution ([ADR 0001](../../design/adrs/0001-claims-enrichment-via-tower.md)) | Enrichment and identity resolution always report tower unreachable, so no login completes; portcullis warns at startup |
| `keepUpstream` | keep | Forwarding Stripe webhooks to keep ([ADR 0095](../../design/adrs/0095-portcullis-forwards-stripe-webhooks-to-keep.md)) | `POST /_authstar/webhooks/stripe` answers 502 |
| `lookoutUpstream` | lookout | Posting the auth-funnel analytics events ([ADR 0058](../../design/adrs/0058-analytics-event-shape-corrections.md)) | Portcullis emits no analytics, and warns at startup |

### `lookoutUpstream`

Portcullis posts one event to `{address}/events` for each of these:

- `auth.login-succeeded`, with `idp` and the session's `identityHash`, when the OAuth2 callback issues a session.
- `auth.signup-completed`, beside it, when tower's login-time resolution creates a new account.
- `auth.login-failed`, with `idp` and a coarse `reason` (`state_mismatch`, `pkce_missing`, `token_exchange_failed`, `userinfo_failed`, `incomplete_profile`), when the callback fails for one of those reasons.
- `auth.logout`, with `identityHash` only when the cleared session still verifies.

No request waits on a post. Each post runs in the background with its own 2-second limit, so the key's `timeout` is not used. A slow, refusing, or absent lookout changes no response. A failed post is logged at `debug`, with the static message `analytics event not delivered to lookout` or `lookout rejected analytics event`. No event carries an IP address or an account ID.

Portcullis reaches lookout over plain in-cluster HTTP:

```yaml
lookoutUpstream:
  address: http://lookout.authstar.svc.cluster.local:3000
```

Without the key, portcullis logs `no lookoutUpstream configured in bundle — portcullis emits no analytics events` at `warn` when it starts, and chronicle's auth-funnel report stays empty.

## Application settings

These keys sit under one application, at `tenants.<tenant>.applications.<application>` in the bundle. The rest of an application's keys are in [Story 001](../../design/stories/proxy/001-configuration-and-secrets.md).

### `websocket.idleTimeout`

How long a WebSocket connection through portcullis may stay silent before portcullis closes it ([Story 011a](../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md)). Silent means no byte crossed in either direction. When the time passes, portcullis closes the client's connection and the upstream's together.

| Property | Value |
|----------|-------|
| Type | Whole seconds, above zero |
| Default | `300`, when `websocket` or `idleTimeout` is absent |
| Scope | One application |
| Validation | `0` is refused at startup, with an error naming the tenant and the application |

```yaml
tenants:
  acme:
    applications:
      chat:
        websocket:
          idleTimeout: 600
```

Any byte resets the count, so WebSocket pings and pongs keep a connection open. Raise the value for an application whose clients stay silent longer than 300 seconds and send no pings. A load balancer in front of portcullis usually closes a silent connection sooner, often after 60 to 100 seconds. A client that pings within that limit also stays within portcullis's default.

Each close is logged at `debug` as `websocket relay ended`, with `ended` set to `idle_timeout` and with `idle_timeout_secs`.

The idle timeout is the only thing that closes an open connection that neither side closed. Portcullis checks auth once, at the handshake, so a connection stays open after its session expires or its user logs out ([ADR 0115](../../design/adrs/0115-an-open-websocket-through-portcullis-outlives-its-session-and-its-upstream.md)). An upstream that must stop serving a user who lost access has its client renew over HTTP. When a renewal fails, the upstream closes the connection.
