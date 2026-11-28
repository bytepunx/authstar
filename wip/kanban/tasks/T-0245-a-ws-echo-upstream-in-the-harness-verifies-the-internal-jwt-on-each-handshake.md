---
id: T-0245
type: task
nature: feature
title: A ws-echo upstream in the harness verifies the internal JWT on each handshake and echoes messages
status: done
parent: S-0058
owner: bytepunx
created: 2026-11-28T04:47:41Z
updated: 2026-11-28T22:15:23Z
transitions:
  - to: ready
    at: 2026-11-28T22:10:07Z
    by: agent-S-0058
  - to: in-progress
    at: 2026-11-28T22:10:07Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T22:15:23Z
    by: agent-S-0058
stream: S-0058
tags: [portcullis, integration]
touches: [integration/manifests/18-ws-echo.yaml, integration/scripts/ws-echo-upstream.mjs, scripts/harness-config.test.mjs]
usage:
  source: log
  seconds: 316
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 29
      output: 152
      cache_read: 1990428
      cache_write: 28314
      cost: 0.7783
---
# T-0245 A ws-echo upstream in the harness verifies the internal JWT on each handshake and echoes messages

## Work

Write `integration/scripts/ws-echo-upstream.mjs`, a dependency-free Node script (Node 22 or later): an HTTP server on port 8080 whose `upgrade` handler reads `Authorization: Bearer`, verifies the token as ES256 with the key its `kid` names from the tenant's JWKS, checks `exp`, `iss`, and the protected header's `tenant` (ADR-0089), and answers `401` without upgrading when any check fails. It reads the JWKS over plain HTTP from portcullis's Service (`JWKS_URL`, default `http://portcullis:3710/.well-known/jwks.json`) with `Host` set to a tenant host (`JWKS_HOST`, default `authstar.acme.authstar.app`): portcullis serves the tenant's JWKS on any host of its active applications, so no TLS front is needed. It fetches the JWKS again once when a `kid` is unknown. On a good token it completes the handshake, sends one text frame first carrying the token's `sub` as JSON, then echoes every text frame and answers close and ping. It counts the handshakes it accepted and refused and serves them at `GET /stats` as JSON. It logs structured JSON events to stdout (logging.md) and never logs a token. It listens only when run as the main module, and exports its pure parts (frame encode and decode, the token checks given a JWKS) for tests.

Test those parts in the harness tier, in `scripts/harness-config.test.mjs` (the tier runs only that file with `node --test`): a handshake with a valid token is accepted and one with a bad signature, an unknown `kid`, an expired token, a wrong `tenant`, or no token is refused.

Write `integration/manifests/18-ws-echo.yaml`: a Deployment named `ws-echo` running `node /etc/ws-echo/ws-echo-upstream.mjs` on the chronicle image (`bytepunx/authstar-chronicle:latest`, as the tls-front sidecars run, D-0019: no new image), mounting ConfigMap `ws-echo` (key `ws-echo-upstream.mjs`) at `/etc/ws-echo`, with a TCP readiness probe on 8080, and a Service `ws-echo` on port 8080. The manifest does not hold the ConfigMap: the deploys make it from the script file (T-0246), so the script has one source.

This task waits for none: it is the first layer, beside the deploy wiring and the portcullis application.

## Done when

- The manifest applies cleanly with `kubectl apply --dry-run=client`
- The script accepts a handshake with a valid token and refuses one with a bad signature, an unknown `kid`, an expired token, a wrong `tenant`, or no token, shown by the harness tier's test
- The harness tier passes with `flai test` on the paths changed

## Notes
