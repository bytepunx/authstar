---
id: S-0058
type: story
nature: feature
title: The integration harness opens a WebSocket through portcullis to an echo upstream that verifies the internal JWT
status: done
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:45:02Z
updated: 2026-11-28T23:40:36Z
transitions:
  - to: ready
    at: 2026-11-28T04:54:12Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:07:47Z
    by: agent-S-0058
  - to: review
    at: 2026-11-28T23:40:18Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T23:40:36Z
    by: alex
tags: [portcullis, integration]
topics: [portcullis, websocket, integration, kluster, shell]
touches: [integration/manifests/18-ws-echo.yaml, integration/scripts/ws-echo-upstream.mjs, scripts/kluster-deploy.sh, integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, integration/config/authstar/portcullis.yaml, integration/scripts/scenario-golden-path.sh, integration/scripts/ws-client.mjs, integration/README.md, scripts/harness-config.test.mjs, design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/summary.md, design/issues/I-0058-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md]
after: [S-0055, S-0056]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3685
  estimated: true
  priced_by: estimate
  turns:
    - day: 2026-11-28
      test_runs: 2
      hand_edits: 1
      work: 103
  models:
    - model: claude-opus-5-5
      input: 298
      output: 2525
      cache_read: 27345644
      cache_write: 523327
      cost: 10.7482
  strategic:
    - kind: orchestrator
      seconds: 43
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 27
          output: 190
          cache_read: 899085
          cache_write: 125586
          cost: 1.1027
cost_of_delay:
  value: 756.3
  by: planner-E-0006
  at: 2026-11-28T04:55:10Z
forecast:
  duration: 3h
  delivery: 2026-12-12T19:22:00Z
  basis: "Its own forecast of 3h; 2nd in the pull order with an in-progress limit of 4, behind S-0057."
  by: flai
  at: 2026-11-28T22:07:40Z
finalized:
  by: alex
  at: 2026-11-28T04:54:12Z
---
# S-0058 The integration harness opens a WebSocket through portcullis to an echo upstream that verifies the internal JWT

## Goal

A deployed portcullis passes a WebSocket through to an upstream with a real session, in the kluster harness, so the epic's passthrough is proven against the real gate, the real tenant JWKS, and the real network rather than only loopback tests. The harness has no application that speaks WebSocket today: tenant `acme`'s applications are web, `_admin`, and chronicle. This story adds a small echo upstream as an application of `acme`, and a scenario step that uses the golden path's session against it.

## Acceptance criteria

- [x] The harness deploys a WebSocket echo upstream in the namespace, registered in `integration/config/authstar/portcullis.yaml` as an application of tenant `acme` on a host of its own, with a `cors.origin`; it verifies the internal JWT on each handshake against the tenant's JWKS (`/.well-known/jwks.json` on a tenant host) and refuses one that does not verify
- [x] A scenario step opens a WebSocket through portcullis with the golden path's session cookie and an allowed `Origin`, sends a message and receives its echo, and receives a message the upstream sends unprompted, carrying the `sub` of the token it verified
- [x] The same step shows a handshake with no session and a handshake with an `Origin` outside `cors.origin` refused by portcullis, and the echo upstream reporting no handshake for either
- [x] `scripts/kluster-deploy.sh` and `integration/scripts/deploy.sh` apply and wait for the echo upstream's manifest with the others
- [x] `integration/README.md` describes the echo upstream and the step, and the golden path, with the step, passes in a kluster namespace (`flai kluster deploy`, then `flai checks run`)

## Tasks
- T-0245 A ws-echo upstream in the harness verifies the internal JWT on each handshake and echoes messages
- T-0246 The kluster and local deploys apply 18-ws-echo.yaml and wait for the ws-echo rollout
- T-0247 Tenant acme gains a ws-echo application in the harness's portcullis config, with its host and cors.origin
- T-0248 A golden-path step opens a WebSocket through portcullis with the session, and shows the refused handshakes
- T-0249 integration/README.md describes the ws-echo upstream and the WebSocket step
- T-0275 The golden path, with step 2b, passes in S-0058's kluster namespace
- T-0277 ws-echo and ws-client resolve real paths in their main-module check, so ws-echo listens from its ConfigMap mount

## Notes

The echo upstream needs no image of its own if it is a short Node script in a ConfigMap, run by a stock `node` image: Node's `http` server's `upgrade` event and `crypto` are enough for the handshake and an ES256 verify, and Node 22's built-in `WebSocket` can be the scenario's client. The story's agent chooses; an image built by `scripts/kluster-build.sh` is the other way.

### Planning

`after`: S-0055, whose handshake forwarding and byte passthrough in `portcullis/crates/authstar-proxy/src/proxy/websocket.rs` the deployed portcullis must run for the step's messages to cross; and S-0056, whose `403` for a foreign `Origin` in `cors.rs` criterion 3 checks. Without either on main, the step fails against the image the harness builds.

Tasks and layers: layer 1 holds T-0245 (the upstream and its manifest), T-0246 (the deploy scripts), and T-0247 (the portcullis application), which share no path; the plan fixes the names they share, `18-ws-echo.yaml` and `ws-echo`. Layer 2 is T-0248 (the scenario step), which needs all three. Layer 3 is T-0249 (README and the kluster run).

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `integration/config/authstar/portcullis.yaml` | declared; design: tenant `acme`'s applications |
| `integration/manifests/18-ws-echo.yaml` | layout: the manifests are numbered `1n-<service>.yaml` |
| `integration/scripts/ws-echo-upstream.mjs`, `integration/scripts/ws-client.mjs` | layout: the harness's Node scripts live in `integration/scripts/`, in the harness tier's paths |
| `scripts/kluster-deploy.sh`, `integration/scripts/deploy.sh`, `integration/scripts/deploy-local.sh` | layout: each applies `manifests/1[0-7]-*.yaml`, which leaves `18-` out; criterion 4 |
| `integration/scripts/scenario-golden-path.sh` | design: the golden path the kluster checks run (`scripts/smoke.sh`); criteria 2 and 3 |
| `integration/README.md` | co-change 43%; criterion 5 |

`flai touches suggest` also listed every other service's harness config at 29%: they changed with `portcullis.yaml` for signet layout work, and no other service's config changes here, so they are left out. No folder touch is kept.

Figures:

- Forecast: `flai forecast` gave 36m, 154 s per unit of size over 7 done large feature stories, times size 14. It is raised to 3h: the upstream hand-rolls the WebSocket handshake and an ES256 check against the JWKS, and each kluster deploy and checks run takes minutes, with the harness's record of live-only failures (the TH-0047 domain patch among them). flai plays the delivery out from the pull order.
- Cost of delay: 756.30 USD a week, as the operator set it on TH-0105: `flai cod`'s share of E-0006's 2000 USD-a-week penalty by forecast (3h of 7h56m). It stands.
