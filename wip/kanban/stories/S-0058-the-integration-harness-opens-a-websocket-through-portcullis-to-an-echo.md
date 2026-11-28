---
id: S-0058
type: story
nature: feature
title: The integration harness opens a WebSocket through portcullis to an echo upstream that verifies the internal JWT
status: backlog
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:45:02Z
updated: 2026-11-28T04:49:21Z
transitions: []
tags: [portcullis, integration]
topics: [portcullis, websocket, integration, kluster, shell]
touches: [integration/manifests/18-ws-echo.yaml, integration/scripts/ws-echo-upstream.mjs, scripts/kluster-deploy.sh, integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, integration/config/authstar/portcullis.yaml, integration/scripts/scenario-golden-path.sh, integration/scripts/ws-client.mjs, integration/README.md]
after: [S-0055, S-0056]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
forecast:
  duration: 3h
  delivery: 2026-12-28T23:38:00Z
  basis: "Its own forecast of 3h; 19th in the pull order with an in-progress limit of 4, behind S-0032, S-0046, S-0048, S-0029, S-0034, S-0035, S-0036, S-0040, S-0041, S-0042, S-0044, S-0045, S-0047, S-0049, S-0050, S-0051, S-0053, S-0054, S-0055, S-0056 and S-0057."
  by: flai
  at: 2026-11-28T04:49:21Z
---
# S-0058 The integration harness opens a WebSocket through portcullis to an echo upstream that verifies the internal JWT

## Goal

A deployed portcullis passes a WebSocket through to an upstream with a real session, in the kluster harness, so the epic's passthrough is proven against the real gate, the real tenant JWKS, and the real network rather than only loopback tests. The harness has no application that speaks WebSocket today: tenant `acme`'s applications are web, `_admin`, and chronicle. This story adds a small echo upstream as an application of `acme`, and a scenario step that uses the golden path's session against it.

## Acceptance criteria

- [ ] The harness deploys a WebSocket echo upstream in the namespace, registered in `integration/config/authstar/portcullis.yaml` as an application of tenant `acme` on a host of its own, with a `cors.origin`; it verifies the internal JWT on each handshake against the tenant's JWKS (`/.well-known/jwks.json` on a tenant host) and refuses one that does not verify
- [ ] A scenario step opens a WebSocket through portcullis with the golden path's session cookie and an allowed `Origin`, sends a message and receives its echo, and receives a message the upstream sends unprompted, carrying the `sub` of the token it verified
- [ ] The same step shows a handshake with no session and a handshake with an `Origin` outside `cors.origin` refused by portcullis, and the echo upstream reporting no handshake for either
- [ ] `scripts/kluster-deploy.sh` and `integration/scripts/deploy.sh` apply and wait for the echo upstream's manifest with the others
- [ ] `integration/README.md` describes the echo upstream and the step, and the golden path, with the step, passes in a kluster namespace (`flai kluster deploy`, then `flai checks run`)

## Tasks
- T-0245 A ws-echo upstream in the harness verifies the internal JWT on each handshake and echoes messages
- T-0246 The kluster and local deploys apply 18-ws-echo.yaml and wait for the ws-echo rollout
- T-0247 Tenant acme gains a ws-echo application in the harness's portcullis config, with its host and cors.origin
- T-0248 A golden-path step opens a WebSocket through portcullis with the session, and shows the refused handshakes
- T-0249 integration/README.md describes the ws-echo upstream and the WebSocket step, and the golden path passes in kluster

## Notes

The echo upstream needs no image of its own if it is a short Node script in a ConfigMap, run by a stock `node` image: Node's `http` server's `upgrade` event and `crypto` are enough for the handshake and an ES256 verify, and Node 22's built-in `WebSocket` can be the scenario's client. The story's agent chooses; an image built by `scripts/kluster-build.sh` is the other way.
