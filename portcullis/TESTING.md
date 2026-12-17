# Testing Conventions

Rust's normal `cargo test` conventions, not a forced port of the Node services' three-npm-script
tier naming — but the same underlying philosophy as every other authstar service's `TESTING.md`:

- **Unit tests** (`#[cfg(test)] mod tests` inline, one per module) — pure-function/small-surface
  contracts with no I/O: exempt-route matching, browser detection, PKCE/duration parsing, prefix
  routing, cookie building, identity-hash HMAC, key parsing/fingerprinting, enrichment-response
  parsing, startup-bundle validation.
- **Behavior/integration tests** (`crates/authstar-middleware/tests/integration_tests.rs`,
  `crates/authstar-proxy/tests/integration_tests.rs`) — a real axum app (the actual gate, CORS
  layer, OAuth2 routes, and reverse-proxy handler — not mocks of them), driven in-process via
  `tower::ServiceExt::oneshot`, with only the *external* dependencies faked: `wiremock` stands in
  for the OIDC provider and for tower, and for authstar-proxy's own tests, for the tenant
  upstream. This is the same shape ref-proxy's own integration tests used, and matches every
  other authstar service's "real request handling, faked external calls" behavior tier.
- **Real-transport integration tests** (`crates/authstar-config/tests/mtls_integration_tests.rs`)
  — a third tier, added this pass, for exactly one thing that doesn't fit either bucket above: the
  east-west SPIFFE mTLS wiring (see "East-west mTLS for tower" below). Not pure-function (it opens
  real loopback TCP+TLS connections), and not "fake the external dependency, drive the real app"
  either — there's no axum app here, just a real `rustls` mutual-TLS handshake against a real
  local listener, proving the `reqwest`+`rustls` transport plumbing is genuine rather than mocked.
- **Real signet integration** (`crates/authstar-config/examples/signet_smoke.rs`) — not a
  `#[test]`, because `dial_workload` needs the SPIFFE Workload API socket, which only exists
  inside a pod with the `csi.spiffe.io` CSI volume mounted. This *was actually run* against a
  live signet+SPIRE cluster during this pass — see "Real signet integration" below for exactly
  what was verified, the bug it found (and the fix), and the anomaly it surfaced.

Run everything:

```bash
cargo build --workspace
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
```

**Clippy in CI is the latest stable.** CI's `rust` job installs its toolchain with
`dtolnay/rust-toolchain@stable`, so it lints with the newest stable clippy. A lint new in a stable
release can fail main while an older local toolchain passes, as `result_large_err` did under Rust
1.100. Run `rustup update stable` before running clippy, so your local lint matches CI's.

**Test counts, all green** (as `cargo test --workspace -- --list` lists them):
`authstar-config` 27 unit + 3 real-transport mTLS integration tests; `authstar-middleware` 88
unit + 78 integration tests; `authstar-proxy` 11 unit + 39 integration tests
(`integration_tests.rs` 9, `me_tests.rs` 6, `refused_upstream_tests.rs` 2, `webhook_tests.rs` 6,
`websocket_tests.rs` 16). **246 tests total.** Clean `cargo build --workspace` and clean `cargo
clippy --workspace --all-targets -- -D warnings` (zero warnings, not just zero errors).

**Unreachable upstreams.** A test that needs an upstream that refuses connections takes it from
`common::refused_upstream()` in `crates/authstar-proxy/tests/common/mod.rs`, never from a port it
binds and frees: a parallel test's server, or wiremock's `MockServer`, can be given a freed port
and answer, as it once answered 404 where 502 was expected (I-0065). The helper's socket is bound
but never listens, so its port stays taken while the returned guard lives and a connect to it is
refused at once, which the proxy answers with 502 rather than a 504 timeout. Its guarantee is
tested in `refused_upstream_tests.rs`. `answers_502_when_the_upstream_is_unreachable`,
`upstream_unavailable_returns_502`, and `keep_unreachable_is_502` use it.

---

## Coverage — implemented vs. deferred

Per the driving task's instruction to prioritize a coherent, fully-working critical path over
shallow coverage of all 27 design stories (the same scoping call `keep`/`herald`/`steward`/`web`
each made), this pass implements the full critical-path list end to end:

| Story | What's implemented | Depth |
|---|---|---|
| 001 — Configuration and secrets | Bootstrap env parsing, `dial_workload`, `GetServiceBundle`, typed bundle model, secret decoding, startup validation, restart-lock wait/release | Full — unit tests, and a **real** live run against signet (see below) |
| 003 — Exempt route matching | Exact + trailing-`/*` prefix matching | Full — unit tests match the story's own test table exactly |
| 004 — OIDC discovery | Concurrent per-tenant/provider discovery, per-tenant/provider failure isolation, 10s timeout | Full, minus the `/provider-discovery-status` fire-and-forget report to tower (see Deferred) |
| 005 — OAuth2 login initiation | PKCE (S256), CSRF state, cookie issuance | Full — RFC 7636 test vector, integration tests |
| 006 — OAuth2 callback | State/PKCE validation, token exchange, userinfo fetch, identity hash + tower `/identities/resolve` within a 15 s budget and with no retry (`RESOLVE_TIMEOUT`, I-0084), session issuance | Full — minus the identity-*linking* branch (Story 024, deferred). A resolve answered after 7 s still issues a session, and one past a short budget given through `resolve_identity_within` fails once, unretried, which the callback answers 500. Dispatches `auth.login-succeeded`, `auth.signup-completed` (on `isNewAccount: true`), and `auth.login-failed` with ADR 0058's `reason` (Story 020) |
| 007 — Return URL preservation | `authstar-return` cookie, `is_safe_return_url` | Full — story's own test table covered exactly |
| 008 — JWT session cookie issuance | ES256 signing, per-tenant keys from signet secrets, full claims/cookie tables | Full |
| 009 — JWT verification | `kid`-selected key, issuer/audience/expiry checks, 30s leeway | Full — no rotation-overlap (see Judgment calls) |
| 010 — Internal JWT generation | Allow/Deny/Unreachable three-way outcome, role merge, `enrichment_status`, 60s TTL | Full, with one documented policy simplification (fail-open only, see Judgment calls) |
| 011 — HTTP reverse proxy | Method/header/body forwarding, hop-by-hop stripping, `X-Forwarded-*`, 502/504 mapping | Full, minus true streaming (buffers request/response bodies, matching ref-proxy's own behavior — see Judgment calls) |
| 011a — WebSocket upgrade | The handshake's origin check and the gate's refusals of a handshake (S-0056); handshake forwarding with the internal JWT, non-101 relay, 502/504, byte passthrough both ways after the `101`, close of both sides together (S-0055); the application's `websocket.idleTimeout`, and a busy connection outliving its tokens (S-0057). See "WebSocket handshake refusals", "WebSocket handshake and passthrough", and "WebSocket idle timeout and session end" below | Full |
| 012 — Prefix route matching | Longest-prefix-wins, stable tie-break, path stripping | Full — story's own example table covered exactly |
| 013 — Authentication gate | Tenant status check before application resolution, JWT verify, exempt check, enrichment branching | Full |
| 014 — Browser/API detection | `Accept` header heuristic | Full — story's own test table covered exactly |
| 015 — Gate rejection responses | 401/403+/503 generic bodies, `WWW-Authenticate`, detail-server-side-only | Full |
| 016 — Logout | Cookie clearing, redirect, `auth.logout` dispatch (identity hash only for a session that verifies) | Full |
| 017 — Provider list endpoint | JSON list, capitalized display names, working-providers-only | Full |
| 018 — Provider selection page | Minimal HTML picker | Full (as the story's own fallback path; Story 023's `web`-proxying primary path is deferred) |
| 019 — CORS | Origin matching, preflight, credentialed headers | Full |
| 020 — Analytics event ingestion | Fire-and-forget `auth.*` dispatch to lookout's `POST /events` from the callback and logout, configured by the optional `lookoutUpstream` bundle key; wiremock tests for each event, each failure reason, and a hanging, refusing, or failing lookout | Partial — `analytics.request`, `auth.invite-redeemed`, the client-side ingestion route, per-application sampling, and SPIFFE mTLS to lookout are deferred |
| 021 — Usage metering reporting | — | **Deferred** |
| 022 — Stripe webhook passthrough | — | **Deferred** |
| 023 — Branded page proxying | `/_authstar/upgrade` and its return pages only (see "Hosted upgrade page" below) | Partial — `/oauth2/select` and `/_authstar/link/confirm` still deferred |
| 024 — Self-service identity linking | — | **Deferred** |
| 025 — Self-service widget data proxying | — | **Deferred** |
| 026 — SES webhook passthrough | — | **Deferred** |
| 027 — Batched usage reporting | — | **Deferred** |

### Why the rest of 020 and 021–027 are deferred

Per the driving task's own priority list, these were explicitly lower priority than the critical
path above, and every one of them is additive — a new reserved route proxied to a specific
backend (`keep`, `herald`, `web`, `lookout`) — rather than something the core gate/OAuth2/proxy
machinery needs in place first. Concretely, what's missing to implement them:

- **020**'s server-side `auth.*` dispatch is built: portcullis posts each event to lookout's
  `POST /events` over plain in-cluster HTTP with the shared `http_client`, on a spawned task with
  a 2s timeout (`authstar-middleware/src/analytics.rs`), and lookout publishes it. What is left is
  the per-request `analytics.request` event, `auth.invite-redeemed`, the client-side
  `/_authstar/analytics/events` route, per-application sampling, and SPIFFE mTLS to lookout.
- **021/027** need a RabbitMQ publisher (`lapin`, already identified in `tech-stack.md` as
  portcullis's AMQP client) and/or an internal-JWT-authenticated local route — straightforward
  additions on top of the existing gate/JWT code, not attempted here for time.
- **022/026** are the simplest deferred stories (unauthenticated passthrough to `keep`/`herald`)
  but still need a second SPIFFE-mTLS-authenticated `reqwest` client wired up (see "Known gap:
  east-west mTLS" below) to be done for real rather than faked.
- **023/024/025** all depend on `webUpstream` proxying to `web` plus (024) a second pending-link
  cookie flow and (025) prefix-based multi-backend routing analogous to what
  `authstar-proxy::proxy::routing` already does for tenant upstreams — architecturally
  straightforward given the existing `RouteResolver`, just not built.

011a is no longer deferred: the handshake, the byte passthrough (S-0055), the handshake's
refusals (S-0056), and the idle timeout (S-0057) are built, see below.

### WebSocket handshake and passthrough (Story 011a, S-0055)

`proxy_handler` hands a `GET` with `Connection: upgrade` and `Upgrade: websocket` to
`authstar-proxy::proxy::websocket::forward_upgrade`. The handshake is forwarded as a plain request
is, by prefix routing, with `X-Forwarded-*` and the gate's internal JWT as `Authorization: Bearer`
in place of the client's, but keeping `Connection`, `Upgrade`, and `Sec-WebSocket-*`. It goes
through `proxy_http_client` with reqwest's `Response::upgrade`, as HTTP/1.1 (reqwest's default TLS
has no ALPN, so an `https` upstream answers on HTTP/1.1 too), bounded by `upstream.timeout` until
the upstream answers. Any answer but `101` is relayed as a plain response is; an unreachable
upstream is `502` and a slow one `504`. On `101` the client gets the upstream's handshake headers,
and `relay` copies bytes both ways, a read at a time, flushing each write. When one side ends its
stream, writing to the other is shut down and the other direction gets `HALF_CLOSE_GRACE` (5s) to
end too, so a close frame's reply still crosses; then both connections are dropped, whether or
not it did. An error on either side drops both at once.

The tests in `crates/authstar-proxy/tests/websocket_tests.rs` run the app on a loopback listener
against a tungstenite upstream on another:

| Case | Test |
|---|---|
| Handshake reaches the upstream with `Connection`, `Upgrade`, `Sec-WebSocket-*`, `X-Forwarded-*`, the upstream's `Host`, and only the internal JWT; the client gets `101` with the upstream's headers | `forwards_the_handshake_with_its_upgrade_headers_and_the_internal_token` |
| A handshake under a prefix route (Story 012) reaches that route's upstream with the prefix stripped, and the default upstream gets nothing | `a_handshake_under_a_prefix_route_reaches_that_routes_upstream_with_the_prefix_stripped` |
| Upstream `400`, `403` relayed with status, headers, and body | `relays_an_upstream_400_unchanged`, `relays_an_upstream_403_unchanged` |
| Unreachable upstream `502`, handshake past `upstream.timeout` `504` | `answers_502_when_the_upstream_is_unreachable`, `answers_504_when_the_handshake_outlasts_the_upstream_timeout` |
| Text, binary, and a 64 KiB message both ways, and one the upstream sends first | `text_and_binary_messages_cross_both_ways` |
| A close from either side reaches the other and ends both connections | `a_close_from_the_client_reaches_the_upstream_and_ends_both_connections`, `a_close_from_the_upstream_reaches_the_client_and_ends_both_connections` |
| Through the real gate (`build_app`), a session upgrade and an API-key upgrade each carry an internal JWT the upstream verifies with the tenant's internal public key (ES256, `kid`, `tenant` header), the API-key one with `apiKeyId` | `a_session_upgrade_reaches_the_upstream_with_a_verifiable_internal_jwt`, `an_api_key_upgrade_reaches_the_upstream_with_a_verifiable_internal_jwt` |
| A session upgrade with the client's own `Authorization`: only the internal JWT reaches the upstream | `a_session_upgrade_with_the_clients_own_authorization_forwards_only_the_internal_jwt` |

Unit tests in `websocket.rs` run `relay` on `tokio::io::duplex` streams with a short grace: the
reply to a close crosses before both end, a side that never ends is cut off after the grace, and
an error on one side drops the other at once.

### WebSocket idle timeout and session end (Story 011a, S-0057)

`relay` notes when it last read a byte from either side. When the application's
`websocket.idleTimeout` passes with no byte read, it drops both connections and logs
`websocket relay ended` at `debug`, with `ended="idle_timeout"` and `idle_timeout_secs`. It reads
no frame, so pings and pongs count as bytes. Auth is checked once, at the handshake: a busy
connection outlives its tokens ([ADR 0115](../design/adrs/0115-an-open-websocket-through-portcullis-outlives-its-session-and-its-upstream.md)).

The setting's tests are unit tests in `authstar-config`:

| Case | Test |
|---|---|
| Default `300` with no `websocket` object, and with no `idleTimeout` key | `websocket_idle_timeout_defaults_to_300_without_the_object`, `websocket_idle_timeout_defaults_to_300_without_the_key` |
| A given value, and signet's whole-number float (`120.0`) | `websocket_idle_timeout_takes_the_given_value`, `websocket_idle_timeout_parses_signets_whole_number_float` |
| `0` refused at startup, naming the tenant and the application; `1` and absent pass | `websocket_idle_timeout_of_zero_is_refused_naming_tenant_and_application`, `websocket_idle_timeout_above_zero_or_absent_is_not_an_error` |

Unit tests in `websocket.rs` run `relay` on `tokio::io::duplex` streams on tokio's paused clock
(`test-util`), so they wait no real time:

| Case | Test |
|---|---|
| A pair that sends nothing is dropped after the idle timeout, and both sides are released | `a_pair_that_sends_nothing_is_dropped_after_the_idle_timeout` |
| Bytes one way, then the other, push the deadline back past several timeouts | `bytes_either_way_push_the_idle_timeout_back` |

The tests in `tests/websocket_tests.rs` use real loopback sockets with an `idleTimeout` of 1
second on real time, since real sockets and a paused clock do not mix:

| Case | Test |
|---|---|
| A silent connection is closed on both sides at the timeout, with no close frame: the client's read fails rather than returning a message, as a browser's 1006 | `a_silent_connection_is_closed_on_both_sides_at_the_idle_timeout` |
| Traffic client to upstream only, then upstream to client only, keeps it open past the timeout; silence then closes it | `traffic_one_way_then_the_other_keeps_a_connection_open` |
| Pings and their pongs alone keep it open | `pings_and_pongs_alone_keep_a_connection_open` |
| Through the real gate, a connection that carries traffic stays open past its session JWT's expiry (the gate then refuses the cookie with 401) and past its internal JWT's 60-second `exp`. The upstream got one internal JWT, and tower's `/enrich` was called once | `a_busy_connection_outlives_its_session_jwt_and_its_internal_jwt` |

The last test waits about 62 seconds of real time, because the internal JWT's `exp` is wall-clock
time. It is the longest test in the portcullis tier.

### Hosted upgrade page (ADR 0065, ADR 0066)

`authstar-middleware::upgrade` forwards these routes to `webUpstream`, on the same path and query,
inside the auth gate (they are never exempt):

| Route | Method |
|---|---|
| `/_authstar/upgrade` | `GET` (plan list), `POST` (the form action that answers web's 303 to Stripe Checkout) |
| `/_authstar/upgrade/success` | `GET` |
| `/_authstar/upgrade/cancelled` | `GET` |

The forward carries the gate's internal JWT as `Authorization: Bearer` and the inbound host as
`X-Forwarded-Host`. It relays web's status, headers (every `Set-Cookie`), and body unchanged.
Redirects are never followed (`proxy_http_client`). An unreachable web answers 502, a timeout
504, and no `webUpstream` 503. There is no fallback page. The tests are the `upgrade_*` cases in
`crates/authstar-middleware/tests/integration_tests.rs`: the forward with the JWT and host, the
form post's unfollowed 303, the return pages with their query, the redirect to sign-in without a
session, 503, 502, and 504.

### WebSocket handshake refusals (Story 011a, S-0056)

`authstar-middleware::cors::cors_layer` refuses a WebSocket handshake (`Connection: upgrade`,
`Upgrade: websocket`) whose `Origin` is neither in the application's `cors.origin` nor its own
origin (`server.publicUrl`, or a host in `hosts` on the request's scheme, `X-Forwarded-Proto`
else `https`). It answers `403` with the gate's generic body before the gate runs, so a
cross-site page cannot open a connection with the user's cookies. A handshake with no `Origin`
goes on to the gate, which refuses it as it refuses any request. Unit tests in `cors.rs` cover
the matching rule: upgrade detection, the scheme, the public URL, a host with and without a port,
a host on the other scheme, and a foreign or `null` origin.

The integration tests are the `ws_handshake_*` cases in
`crates/authstar-middleware/tests/integration_tests.rs`. Each drives a handshake through the real
CORS layer and gate to a fallback that forwards what passes to a `wiremock` upstream, which
expects zero requests for a refusal and one for a pass:

| Case | Answer | Upstream | Test |
|---|---|---|---|
| Foreign `Origin`, valid session | `403`, generic body, no CORS headers, tower not called | none | `ws_handshake_from_a_foreign_origin_is_403_before_the_gate_and_the_upstream` |
| A host's origin on the other scheme | `403` | none | `ws_handshake_from_a_host_origin_on_another_scheme_is_403` |
| No session, no API key, non-browser `Accept` | `401` | none | `ws_handshake_without_session_or_api_key_from_a_non_browser_is_401` |
| No session, no `Accept` (a browser by Story 014) | `302` to the login URL | none | `ws_handshake_without_session_or_accept_is_redirected_as_a_browser_and_never_forwarded` |
| Expired session | `401` | none | `ws_handshake_with_an_expired_session_is_401` |
| Invalid session | `401` | none | `ws_handshake_with_an_invalid_session_is_401` |
| Enrichment `Deny` (403) | `403`, generic body | none | `ws_handshake_with_an_enrichment_deny_gets_its_status` |
| `Origin` in `cors.origin` | forwarded, `Access-Control-Allow-Origin` echoed | one | `ws_handshake_from_a_cors_origin_with_a_session_reaches_the_upstream` |
| `Origin` is `server.publicUrl` | forwarded | one | `ws_handshake_from_the_public_url_origin_reaches_the_upstream` |
| A host's origin on the request's scheme | forwarded | one | `ws_handshake_from_a_host_origin_on_the_request_scheme_reaches_the_upstream` |
| No `Origin`, API key | forwarded | one | `ws_handshake_without_origin_with_an_api_key_reaches_the_upstream` |
| Plain request, foreign `Origin` | forwarded, no CORS headers | one | `plain_request_from_a_foreign_origin_still_reaches_the_upstream` |

The two `403` cases fail against `cors.rs` as it was before S-0056, which forwarded them.

---

### Restart supervisor (S-0084, ADR-0121)

A signet restart keeps portcullis's container. On a bundle change `main.rs` shuts down, releases
the restart lock, and exits 75 (`RESTART_EXIT_CODE`); every other path exits as before. The
image's PID 1 is `portcullis-supervisor` (`crates/authstar-supervisor`), which starts
`/portcullis` again on 75, ends with the child's code on any other exit (128 plus the signal's
number for a signal), forwards SIGTERM and SIGINT and then exits with the child's code, and ends
with 75 after more than 5 restarts within 60s ([I-0062](../design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md)).

`crates/authstar-supervisor/tests/supervisor_tests.rs` covers each rule three ways: on
`RestartPolicy` alone, on the `supervise` loop with a fake launcher, and on real `/bin/sh`
children, through the library and through the built `portcullis-supervisor` binary. The listening
line reads `portcullis listening on`, which the golden path's `relisten_logged`
(`integration/scripts/lib.sh`) reads as the end of an in-container restart.

### Bundle watch log lines (S-0118)

`client.rs` logs every stage of the bundle watch at `info`, and each line carries `namespace` and
`service`. A push that portcullis picks up logs these lines, in this order:

| Line | Fields beyond namespace and service | Logged when |
|------|-------------------------------------|-------------|
| `signet bundle watch opening` | `attempt`, `reopen` | Before each open of `WatchServiceBundle`, the first (`attempt=1`) and every reopen |
| `signet bundle watch opened` | `attempt`, `reopen` | When the open answers. signet sends a stream's headers only with its first message; a signet that sends `EVENT_TYPE_CURRENT` on open answers at once, an older one only with the first change |
| `signet bundle watch ignored event` | `event_type`, and `revision` for `EVENT_TYPE_CURRENT` (2) | An event that is not a change, which the watch skips: an opening event at the revision last seen, or another type |
| `signet bundle changed while the watch was closed` | `last_revision`, `revision` | An opening event whose revision differs from the last one seen, from the fetch or an earlier stream: a change made while no stream was open. It is a change, and `change noticed` follows |
| `signet bundle change noticed` | | The first change |
| `waiting for signet restart lock` | | The debounce ended |
| `signet restart lock acquired` | | `acquire_lock` returned |
| `bundle changed and restart lock acquired — shutting down` | | `main.rs` begins the restart |
| `portcullis listening on` | | The new process serves again |

`signet bundle watch ended` (`err`, `backoff_ms`) is logged whenever a stream ends or an open
fails. The watch reopens the stream after the backoff, and then `opening` follows. The restart wait
fails only on cancellation, and `main.rs` then logs `restart-wait failed` with the namespace and
service.

What each failure looks like in the log after a push:

| Case | What the log shows |
|------|--------------------|
| The watch never saw the push | The last `opening` or `opened` line has no `change noticed` after it. A wrong namespace or service shows in those lines' fields |
| An open still waiting on signet | `opening` with no `opened` after it |
| The stream died | Repeated `watch ended` lines, each followed by `opening` |
| signet sent an event that is not a change | `ignored event`, with its `event_type`, and no `change noticed` |
| The watch saw the push and is stuck on the lock | `waiting for signet restart lock` with no `restart lock acquired` after it |
| The lock was taken but the restart did not finish | `restart lock acquired` with no `listening on` after it |

The golden path's `restart_lock_logged` and `relisten_logged` match `restart lock acquired`, which
both the `client.rs` line and the `main.rs` line contain. Unit tests in `client.rs` pin the open and
ignored-event lines: `a_reopened_stream_logs_its_open_with_the_namespace_and_service` and
`an_ignored_event_logs_its_type`; `a_change_made_while_the_watch_was_closed_logs_both_revisions`
and `an_opening_event_that_is_not_a_change_logs_its_revision` pin the revision lines.
`main.rs`'s `fetched bundle from signet` line carries the `revision` the watch starts from.

### A change made while the watch was closed was never acted on (S-0118)

BroadKeep pushed a `portcullis.yaml` into a portcullis that had run for 74 minutes, and portcullis
answered the new host's unknown-host 404 until its deployment was restarted (S-0118). The golden
path's step 6c, the same push into a portcullis a few minutes old, passed before any fix: the push
alone does not trigger the fault.

The cause S-0118 found is in portcullis's own watch composition (D-0156), which signet's fix for
the same gap never reached:

- signet's server ends every workload connection at the client SVID's expiry (signet ADR-0004,
  server v0.12.1 and later), so portcullis's watch stream ends and is reopened about once an SVID
  lifetime, an hour by SPIRE's default. Until it reopens, after a backoff of 1 s doubling to 30 s,
  no stream is open.
- `WatchServiceBundle` sends only changes made while a stream is open. A change made while none
  was, or between portcullis's fetch and its watch's first open, was never reported (signet
  I-0048, I-0052), so portcullis served its old config until its next restart.
- signet fixed this for its own clients in S-0074 (signet ADR-0006, ADR-0011): each stream opens
  with `EVENT_TYPE_CURRENT` and the bundle's revision, `GetServiceBundle` returns the revision too,
  and a client acts when a reopened stream's revision differs from the last one it saw. Portcullis
  composes its watch itself and skipped that event as "not a change".

The fix: portcullis takes the revision from its fetch (signet-client 0.7.6, which carries it) and
starts its watch from it (`SignetSource::wait_for_restart_from`). The watch keeps the last
non-empty revision across reopens, and an opening event at another revision is a change. An empty
revision on either side, from a signet that predates it, is not. signet-client 0.7.6 also ends a
workload connection one second before either end's certificate expires (signet ADR-0009).

Evidence, in `client.rs`'s unit tests, each of which failed before the fix:
`a_change_made_while_the_watch_was_reconnecting_is_a_change`,
`a_change_between_the_fetch_and_the_first_open_is_a_change`,
`a_change_is_a_change_and_its_revision_is_the_last_seen`, and
`a_change_made_while_the_watch_was_closed_logs_both_revisions`.
`an_opening_event_at_the_same_or_an_unknown_revision_is_not_a_change` pins what is not a change.

## Real signet integration

This was **actually run**, not just written and left unverified. Summary of what was done and
found (full reproduction steps below, since the live registration was cleaned up afterward — see
"Cleanup" at the end of this section):

1. Found an already-running `k3d` cluster (`signet-smoke`, from the `signet-smoke-test` project
   at `~/git/signet-smoke-test`) with a real signet + SPIRE installation already healthy —
   `kluster up --profile signet` was not needed from scratch since this environment already had
   one.
2. Registered a new namespace/ServiceAccount (`smoke-portcullis`/`portcullis`) — auto-covered by
   the cluster's existing wildcard `ClusterSPIFFEID` (`spiffe://smoke.cluster.local/ns/{ns}/sa/{sa}`),
   no manual SPIRE registration entry needed.
3. Authored a config document (`config/smoke-portcullis/portcullis.yaml`, matching
   `authstar_config::bundle::Bundle`'s shape) and four secrets (`signet secret set`, SOPS-
   encrypted) for a one-tenant bundle, committed and pushed to the already-registered git repo,
   then `signet repo sync`'d.
4. Built `crates/authstar-config/examples/signet_smoke.rs` — a small binary that does exactly
   what portcullis's own `main.rs` does at startup: `BootstrapEnv::from_env()`, `SignetSource::
   dial` (real SPIFFE mTLS), `.fetch()` (real `GetServiceBundle`), asserts on the decoded
   config/secrets, then also exercises `wait_for_restart`'s restart-lock RPC path. Packaged into
   a throwaway Docker image (`crates/authstar-config/examples/Dockerfile.smoke`), imported
   directly into the k3d node's containerd (`ctr images import`, no registry needed), run as a
   Kubernetes `Job` with the `csi.spiffe.io` volume mounted exactly like `signet-smoke-test`'s
   own `echo-rust.yaml` manifest.
5. **First run failed** — see "Real bug #1" below. Fixed, rebuilt, redeployed, **passed**:

   ```text
   SMOKE: dialing signet at signet.signet.svc.cluster.local:8443 (namespace=smoke-portcullis, service=portcullis, trust_domain=smoke.cluster.local)
   SMOKE: SPIFFE mTLS connection established
   SMOKE: fetched bundle, config_version=2, tenants=1
   SMOKE: tenant 'acme' present, cookie.domain=app.acme.test, 1 application(s), 1 provider(s)
   SMOKE: decoded tenant-acme-session-key secret, looks like a PEM private key (240 bytes)
   SMOKE: session key parses as a real ES256 keypair
   ```

6. Extended the smoke test to also exercise the restart-lock RPC path (`wait_for_restart`), which
   surfaced **anomaly #2** below (documented, not root-caused — see that section for why it
   doesn't compromise portcullis's own shutdown correctness despite being a real, reproducible
   observation).

### Real bug #1 — protobuf `Struct` has no integer type, breaking `u64` bundle fields

`google.protobuf.Struct`'s `number_value` is *always* a double — there is no integer variant in
the wire format at all. A config value authored as plain YAML `timeout: 30` therefore comes back
from `GetServiceBundle` as the float `30.0`. The first version of `struct_json.rs`'s conversion
(`Number::from_f64`) preserved that as a JSON *float*, and `serde_json`'s strict-by-default
integer deserialization rejected it outright against every `u64`/`u32` bundle field
(`timeout`, `maxAge`, `version`, …):

```text
SMOKE_FAIL: GetServiceBundle failed: parse bundle config: invalid type: floating point `30.0`, expected u64
```

This is a real bug that **only shows up against a real signet fetch** — every unit/behavior test
in this repo builds its test bundles directly as `serde_json::json!{...}` literals, where a bare
`30` is already a JSON integer, so nothing in the fake-backed test suite could have caught this;
only a real `GetServiceBundle` round-trip exercises the actual `prost_types::Struct` -> JSON
conversion path. Fixed in `crates/authstar-config/src/struct_json.rs`'s `number_to_json`: a
whole-number float is now converted to a JSON integer (covering every realistic bundle field —
durations, counts, versions are always whole numbers in this domain), with a regression test
(`whole_number_float_deserializes_as_u64`) and a genuinely-fractional-value test proving that
case still round-trips as a float. Verified fixed by rebuilding and rerunning against the live
cluster (output above).

### Anomaly #2 — `wait_for_restart` did not return promptly after cancellation, in live testing

With a real signet connection (not the `signet-client` crate's own fake-stream unit tests), the
smoke test raced `wait_for_restart(ttl, debounce, cancel)` against a timer that calls
`cancel.cancel()` after 3 seconds. `cancel.is_cancelled()` reported `true` immediately after that
call, but `wait_for_restart` itself did not return — a 20-second `tokio::time::timeout` wrapped
around the call also elapsed:

```text
SMOKE: about to call wait_for_restart at 9.625µs
SMOKE: cancel timer fired at 3.002235543s
SMOKE: cancel.cancel() called, is_cancelled=true
SMOKE_FAIL: wait_for_restart did not return within 20s of a 3s cancellation (elapsed 20.002898926s)
```

Reading `signet-client`'s `restart.rs` source, the cancellation path *looks* correct on paper —
`watch_loop`'s inner loop races `cancel.cancelled()` against `stream.recv()` via `tokio::select!`,
and its own fake-stream unit tests (`watch_loop_coalesces_rapid_changes`, etc.) pass. This pass
did **not** fully root-cause why the real gRPC/SPIFFE-mTLS-backed stream behaves differently —
that would need isolating `watch_bundle` directly from `wait_for_restart`'s additional debounce
logic, which wasn't reached given the time budget for this task. This is reported as an honest,
reproducible **observation**, not a fix — worth filing against `signet-clients` upstream.

**Why this doesn't compromise portcullis's own shutdown correctness** despite being real: look at
`authstar-proxy/src/main.rs`'s actual shutdown race —

```rust
tokio::select! {
    result = server => { ... }        // axum's own graceful shutdown, listening on `cancel`
    result = restart_wait => { ... }  // wait_for_restart(..., cancel.clone())
}
```

Both branches share the *same* `cancel` token. On `SIGTERM`, `cancel.cancel()` fires; axum's
`with_graceful_shutdown` (the `server` branch) is a separate, independently-tested code path that
reacts to the same signal promptly, and `tokio::select!` takes whichever branch resolves first
and **drops** the other — so even if `restart_wait` would have hung exactly as observed above,
portcullis's own signal-driven shutdown does not wait on it. The hang would only matter for a
caller that awaits `wait_for_restart` directly with no sibling future racing the same
cancellation — which portcullis's `main.rs` deliberately doesn't do, precisely because it always
races both under the same `select!`.

S-0083 found the likely reason. Signet sends a server stream's response headers only with its
first message. `WatchServiceBundle` sends none before the first change, and tonic's call waits
for those headers, so `watch_bundle`'s open blocks until a change comes. signet-client 0.6.0 does
not race that open against cancellation. Portcullis's own watch (`authstar-config/src/client.rs`,
S-0083's T-0388) does.

### Anomaly #3 — portcullis never acquires the restart lock (I-0061)

Tower's identity-hash rotation changes portcullis's bundle, but portcullis began no restart
(I-0061). S-0083 reproduced this on its kluster namespace at `b82fd3a`. That commit adds the
stage logs in `client.rs` and makes portcullis log at info when `RUST_LOG` is unset; before it,
`EnvFilter::from_default_env` let only errors through, so portcullis logged no lifecycle line in
the cluster. Portcullis's log during the deploy and golden path:

```text
08:27:09 INFO signet bundle change noticed namespace="s-0083" service="portcullis"
08:27:14 INFO waiting for signet restart lock namespace="s-0083" service="portcullis"
```

Nothing followed. Keep, herald, and tower each took the restart lock and restarted at 08:30.
Golden-path step 6b's rotation at 08:30:48 changed the bundle again, and portcullis still did not
restart: it was no longer watching, only waiting for the lock. Its pod showed 0 restarts at the end.

The cause is an ordering deadlock in `signet_client::acquire_lock` (0.6.0, unchanged on signet's
main):

1. It opens the `AcquireRestartLock` bidi stream with an empty request channel and awaits the
   call. Tonic resolves that call only when the response headers arrive.
2. Only then does it send the first `AcquireRestartLockRequest`.
3. Signet's handler (`server/internal/api/locks.go`) begins with `stream.Recv()` and sends
   nothing, headers included, until that request arrives.

So each side waits for the other, and portcullis waits forever. The Node services use
`@bytepunx/signet-client`, whose call returns at once, and are not affected. So portcullis has
never restarted under signet's lock: the restarts seen after deploys (I-0040) were rollouts.

signet fixed `acquire_lock` in signet-client 0.7.2 (I-0078): it queues the first request before
it awaits the call. Portcullis depends on 0.7.2 since S-0083's T-0390.

### Cleanup

The live registration was reverted after this pass to leave `signet-smoke-test`'s cluster and
git repo as found: the Kubernetes `Job` and `smoke-portcullis` namespace were deleted, the
config/secrets commit was `git revert`'d and pushed, and `signet repo sync` was re-run to remove
them from signet's live state. The `authstar-config/examples/signet_smoke.rs` binary and
`Dockerfile.smoke` are left in this repo as a ready-to-rerun reproduction — to redo this
end-to-end verification:

```bash
kluster up --profile signet --name dev-signet   # or reuse any existing signet+SPIRE cluster
# ... register a namespace/ServiceAccount, author config+secrets via `signet secret set` +
#     `signet repo sync` (see this section's numbered steps above for the exact shape) ...
docker build -f crates/authstar-config/examples/Dockerfile.smoke -t portcullis-signet-smoke .
docker save portcullis-signet-smoke | docker exec -i <k3d-server-container> ctr -n k8s.io images import -
kubectl apply -f <a Job manifest matching signet-smoke-test/manifests/echo-rust.yaml's shape>
kubectl logs job/portcullis-signet-smoke
```

---

## East-west mTLS for tower (fixed this pass; keep/herald/lookout/web still to come)

**Previously a known gap** (see git history for the original writeup): the `reqwest::Client`
`authstar-proxy/src/main.rs` used for tower calls was plain TLS, not SPIFFE mTLS. This pass
replaced it with a real SPIFFE mTLS client, reusing the same `signet-client` already-a-dependency
crate's underlying `spiffe`/`spiffe-rustls` crates portcullis already pulls in (via
`signet-client`'s `spiffe-workload` feature) for its own signet connection.

### What changed

- **`crates/authstar-config/src/mtls.rs`** (new module) — `dial_east_west_client_config` opens a
  second, independent SPIFFE Workload API connection (same socket, same portcullis SVID
  underneath, just a second `spiffe::X509Source` — `dial_workload`'s own `X509Source` is entirely
  internal to `signet-client` and never exposed) and builds a `rustls::ClientConfig` via
  `spiffe_rustls::mtls_client(source)`, closely mirroring `dial_workload`'s own implementation in
  `signet-client/src/client.rs`: same `authorizer::trust_domains([td])` +
  `TrustDomainPolicy::LocalOnly(td)` policy (accept any SPIFFE ID within portcullis's own trust
  domain, not one specific expected identity for tower — see "Judgment calls" below for why).
  `http_client_from_tls_config` then wires that `rustls::ClientConfig` into a `reqwest::Client`
  via `ClientBuilder::use_preconfigured_tls(...)`, the officially supported way to hand `reqwest`
  a caller-built TLS config.
- **`authstar-proxy/src/main.rs`** now builds *two* `reqwest::Client`s at startup: the original
  plain-TLS `http_client` (still used for 3rd-party OIDC discovery/token/userinfo calls — those
  can never be SPIFFE mTLS, they're Google/etc., not another authstar workload) and a new
  `tower_http_client` built via `authstar_config::mtls::dial_east_west_http_client`. Failure to
  build the mTLS client is fatal (`exit(1)`), matching the signet dial's own treatment — both
  depend on the same SPIFFE Workload API socket for the same underlying reason (portcullis's own
  identity), so if the mTLS client can't be built, the signet dial already would have failed
  first.
- **`authstar-middleware`**: `PortcullisState` gained a `tower_http_client` field, threaded
  through `build_state`, and `oauth/callback.rs`'s `/identities/resolve` call now uses it instead
  of the OIDC-only `http_client`. `TowerClaimsEnricher`'s `/enrich` call already had its own
  `client` field — it's now constructed from `tower_http_client` instead of the shared
  `http_client`. The `Allow`/`Deny`/`Unreachable` outcome-handling logic in `enricher.rs` and
  `identities.rs` is untouched — this was purely a transport-security change.

### How this was verified — precisely

- **Real, not mocked**: `crates/authstar-config/tests/mtls_integration_tests.rs` (3 tests) spins
  up a genuine loopback `TcpListener`, performs a genuine `rustls` mutual-TLS handshake via
  `tokio-rustls`, and drives a genuine HTTP/1.1 request/response round trip through `reqwest` —
  against the exact function (`http_client_from_tls_config`) production code calls. One test
  proves the full round trip succeeds (client presents its cert, both sides validate the other's
  cert against a shared CA); one proves the server genuinely rejects a client that presents no
  certificate; one proves the client genuinely rejects a server certificate chaining to an
  untrusted CA. The certs are hand-built with `rcgen`, carrying SPIFFE-shaped URI SANs (e.g.
  `spiffe://test.example/tower`), and verified with `rustls`'s standard
  `WebPkiClientVerifier`/`WebPkiServerVerifier` — genuine X.509 chain validation, genuine mTLS
  enforcement, genuine reqwest/rustls transport plumbing.
- **Not verified live**: `dial_east_west_client_config` itself — the half that sources
  portcullis's own SVID from a live `spiffe::X509Source` and builds the SPIFFE-ID-aware verifier
  via `spiffe_rustls::mtls_client` — has no `#[test]` coverage, for the identical reason
  `SignetSource::dial` doesn't either: it needs the real SPIFFE Workload API socket, which only
  exists inside a pod with the `csi.spiffe.io` CSI volume mounted. This is the same class of gap
  the "Real signet integration" section above already lives with, just not (yet) lifted the same
  way — the `signet_smoke.rs` live-cluster run above proved `dial_workload`'s equivalent
  gRPC/tonic path works against real signet+SPIRE; extending that smoke test (or a sibling
  binary) to also exercise `dial_east_west_client_config` against a mock or real tower listener
  presenting a live SPIRE-issued SVID is the natural next step, not attempted in this pass.
- **Tower's own side is entirely unverified, by design**: tower is being built concurrently by a
  different agent and, as of this pass, almost certainly has no SPIFFE-terminated TLS on its own
  HTTP listener yet (plain HTTP, or none of `/enrich`/`/identities/resolve` even existing yet).
  Nothing in this pass depends on tower's server-side TLS termination being real — the client-side
  wiring is complete and independently verified as above, ready to point at tower's real listener
  once tower terminates SPIFFE mTLS itself. Until then, a real deployed portcullis pointed at a
  real (non-mTLS) tower would fail every enrichment/identity-resolve call at the TLS handshake
  (tower's plain-HTTP listener won't complete a TLS handshake at all) — this surfaces as
  `Unreachable`, which existing fail-open-by-default handling already degrades gracefully from
  (see "Fail-open only" in Judgment calls below), not a crash.
- **keep/herald/lookout/web** still use no client of their own yet (022/026/023/025 are deferred,
  per the coverage table above) — `authstar_config::mtls` is written generically enough
  (`dial_east_west_http_client(env, timeout)`) that wiring any of them up later is a call site, not
  new plumbing.

---

## Judgment calls made without a settled wire contract

The design-story digest available while building this service was extremely detailed on
*behavior* (exact status codes, header names, cookie names, claim names) but occasionally silent
on byte-for-byte wire contracts this implementation still needed to pick something concrete for.
Every one of these is called out in a doc comment at its point of use; collected here for one
place to review them all:

- **Tower's `/enrich` and `/identities/resolve` response shapes**
  (`authstar-middleware/src/enricher.rs`, `identities.rs`): the three-outcome *behavior*
  (`Allow`/`Deny`/`Unreachable`) and their fields are exactly per Stories 010/013/015, but the
  literal HTTP status/body mapping (`200` -> `Allow`, any other status -> `Deny{status, reason}`,
  connection failure -> `Unreachable`) is this pass's own reasonable contract, isolated in
  `parse_enrich_response` for easy adjustment.
- **OAuth2 provider client secrets live in signet's `secrets` map**, not the plain bundle config
  (`authstar-config/src/secrets.rs::provider_client_secret_name`) — despite one digest's prose
  grouping "clientId/clientSecret/discoveryUrl/scope" together as one thing, an OAuth2 client
  secret is unambiguously a secret, and putting it in plain config would defeat the entire point
  of this rewrite.
- **A `towerUpstream` bundle field**, alongside the story-documented `webUpstream` — portcullis's
  whole claims-enrichment design requires knowing tower's address, and Story 001 is explicit that
  signet's bundle is the *only* configuration source, so this couldn't be a bootstrap env var
  either. Follows `webUpstream`'s own precedent rather than inventing a different mechanism.
- **Tenant `status: deleted`** is treated identically to "host not found" (`404`), distinct from
  `suspended`'s `503` — the stories spell out `suspended`'s response precisely but never named
  `deleted`'s.
- **Tower's east-west mTLS authorization is trust-domain-wide, not identity-specific**
  (`authstar-config/src/mtls.rs`) — `dial_east_west_client_config` accepts any SPIFFE ID within
  portcullis's own trust domain (`authorizer::trust_domains([td])` +
  `TrustDomainPolicy::LocalOnly(td)`), the same policy `dial_workload` itself uses for signet,
  rather than an exact-match allow-list naming tower's specific SPIFFE ID. Nothing in the bundle
  schema (`bundle.rs`'s `tower_upstream` field) carries tower's expected SPIFFE ID today, and
  ADR 0001 doesn't specify one either — tightening this to `authorizer::exact([tower's SPIFFE
  ID])` once that's available is a one-line change isolated to this function.
- **Fail-open only** for `Unreachable` enrichment outcomes (`gate.rs`) — Stories 010/013 describe
  *both* fail-open and fail-closed behavior in detail but never name the config key that chooses
  between them per tenant/app; implementing an unconfigurable fail-closed mode would have been
  worse than clearly documenting the simplification.
- **No key-rotation overlap** for session/internal signing keys (`keys.rs`) — the bundle secret
  shape gives exactly one secret name per key purpose per tenant (unlike the identity-hash key,
  which has explicit `-<version>` generations), so there's no second "previous key" to verify
  against during a rotation window. Rotation instead happens via the same restart-triggered
  bundle refetch every other config change uses.
- **`LISTEN_PORT = 3710`** is a fixed constant (`authstar-proxy/src/main.rs`), not bundle-driven
  — the bundle shape has per-application `server.publicUrl` (externally-visible) but no
  portcullis-internal bind-port field, matching `ref-proxy`'s own default.
- **Identity-hash key retention validation** (`authstar-config/src/validate.rs`) only checks the
  obvious failure mode (nonzero cookie lifetime with zero retained key generations) rather than a
  precise duration-vs-generation-count comparison — the bundle only gives a *count* of retained
  generations, not each one's rotation period, so the exact arithmetic Story 001's "retention
  window must cover cookie.maxAge" requirement implies isn't fully checkable from the bundle
  shape alone.
- **Request/response body buffering, not streaming**, in `authstar-proxy/src/proxy/mod.rs` —
  matches `ref-proxy`'s own documented behavior exactly (confirmed in the ref-proxy digest this
  pass was built from); a real streaming proxy would avoid buffering full bodies in memory, left
  as future work consistent with not being a regression from the reference implementation.

## A real bug found in the fake-backed integration tests (not the live signet run)

`wiremock::MockServer::drop` does **not** synchronously stop the server from accepting
connections — a test that dropped a `MockServer` and then expected the next request to it to
fail with connection-refused instead got a real (if unmocked, 404) response, because the
underlying listener was still alive. Fixed by pointing the "simulate an unreachable dependency"
test case at a port nothing listens on (`127.0.0.1:1`) instead of relying on server-drop timing —
see `unreachable_tower_fails_open_with_degraded_token` in
`crates/authstar-middleware/tests/integration_tests.rs`.

## `/_authstar/me/subscription` (S-0006, ADR 0071)

`crates/authstar-middleware/src/me.rs`, mounted by `router::me_routes()` inside the auth gate in
`authstar-proxy`'s `build_app`. Forwards `GET` to keep's `/me/subscription` with the gate's
internal token as a bearer and relays keep's status and body; 401 when the gate minted no token,
503 without `keepUpstream`, 502 when keep is unreachable. `tests/me_tests.rs` drives the handler
with the `ForwardContext` the gate would insert, against a wiremock keep; the gate's own
behaviour is covered by its existing tests. Reaches keep over the plain `http_client`, as the
webhook forward does (ADR 0095), not SPIFFE mTLS.
