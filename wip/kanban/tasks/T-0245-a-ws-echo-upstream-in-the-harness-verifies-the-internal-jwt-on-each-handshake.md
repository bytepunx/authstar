---
id: T-0245
type: task
nature: feature
title: A ws-echo upstream in the harness verifies the internal JWT on each handshake and echoes messages
status: backlog
parent: S-0058
owner: bytepunx
created: 2026-11-28T04:47:41Z
updated: 2026-11-28T04:47:41Z
transitions: []
stream: S-0058
tags: [portcullis, integration]
touches: [integration/manifests/18-ws-echo.yaml, integration/scripts/ws-echo-upstream.mjs]
---
# T-0245 A ws-echo upstream in the harness verifies the internal JWT on each handshake and echoes messages

## Work

Write `integration/scripts/ws-echo-upstream.mjs`, a dependency-free Node script: an HTTP server whose `upgrade` handler reads `Authorization: Bearer`, verifies the token as ES256 with the key its `kid` names from the tenant's JWKS (`https://<tenant host>/.well-known/jwks.json`, through the harness's TLS front as chronicle reaches it), checks `exp` and the protected header's `tenant`, and answers `401` without upgrading when any check fails. On a good token it completes the handshake, sends one text frame first carrying the token's `sub`, then echoes every frame. It counts the handshakes it accepted and refused and serves the counts at `GET /stats`. Unit-test the frame codec and the token checks in the harness tier if it fits (`scripts/harness-config.test.mjs` is the tier's precedent).

Write `integration/manifests/18-ws-echo.yaml`: a ConfigMap holding the script, a Deployment named `ws-echo` running it on a stock `node:22` image, and a Service. Keep the script one file so the ConfigMap is all it needs.

This task waits for none: it is the first layer, beside the deploy wiring and the portcullis application.

## Done when

- The manifest applies cleanly with `kubectl apply --dry-run=client`
- The script accepts a handshake with a valid token and refuses one with a bad signature, an unknown `kid`, an expired token, or no token, shown by a test or a recorded local run
- The harness tier passes with `flai test` on the paths changed

## Notes
