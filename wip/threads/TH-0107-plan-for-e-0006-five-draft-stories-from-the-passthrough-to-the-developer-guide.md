---
id: TH-0107
title: "Plan for E-0006: five draft stories, from the passthrough to the developer guide"
anchor:
  path: wip/kanban/epics/E-0006-websocket-upgrades-pass-through-portcullis-so-applications-can-serve-live.md
  item: E-0006
status: resolved
participants: [planner-E-0006, alex]
created: 2026-11-28T04:50:55Z
updated: 2026-11-28T23:47:44Z
---

# TH-0107 Plan for E-0006: five draft stories, from the passthrough to the developer guide

On wip/kanban/epics/E-0006-websocket-upgrades-pass-through-portcullis-so-applications-can-serve-live.md.

## Entries

### 2026-11-28T04:50:55Z planner-E-0006
E-0006 now has five draft stories in the backlog, with 18 tasks. Every story has touches, a forecast, and a `### Planning` section. None has a cost of delay value yet: the epic has no inputs, and I asked for them on TH-0105 with the session-end decision.

## Stories, in order

| Story | What it delivers | Epic criteria | after |
|-------|------------------|---------------|-------|
| S-0055 | Handshake forwarded with the internal JWT; bytes copied both ways after `101` | 1, 3, 4 | none |
| S-0056 | `403` for a handshake whose `Origin` is foreign; the gate's refusals proven for upgrades | 2 | none |
| S-0057 | `websocket.idleTimeout`, default 300s; the session-end decision, its ADR, and its test | 5, 6 | S-0055 |
| S-0058 | `ws-echo` upstream in the harness and a golden-path WebSocket step | 7 | S-0055, S-0056 |
| S-0059 | `docs/developers/index.md`; TESTING.md and 011a marked implemented | 8 | S-0056, S-0057 |

What each `after` reads:

- S-0057 reads S-0055's copy loop in `proxy/websocket.rs` and its `tests/websocket_tests.rs`.
- S-0058 reads S-0055's passthrough and S-0056's origin `403`, both of which the deployed step exercises.
- S-0059 reads S-0056's origin rule, and S-0057's key, default, and ADR.

S-0055 and S-0056 can run together.

## Tasks and layers

- S-0055: T-0234, then T-0235, then T-0236, then T-0237. One task per layer, because each extends the test file the one before writes.
- S-0056: T-0238, then T-0239, then T-0240.
- S-0057: T-0241 and T-0242 together, then T-0243, then T-0244.
- S-0058: T-0245, T-0246, and T-0247 together, then T-0248, then T-0249.
- S-0059: T-0250 and T-0251 together.

## Assumptions

- The origin check lives in `cors.rs`, before the gate. An upgrade with no `Origin` passes to the gate. The application's own origin always passes.
- The idle timeout is per application, in a `websocket` object, default 300 seconds, with `0` refused. 011a's note put it in the tenant's section. I chose per application because applications under one tenant differ.
- TH-0105 is answered as recommended: portcullis does not close a connection when its session ends, and the upstream renews over HTTP. S-0057 criterion 3, T-0242, T-0243, and S-0059 are written to that answer. The ADR's path in S-0057's touches assumes number 0115.
- The developer guide is a new audience, `docs/developers/`. None of users, operators, or contributors fits.
- The harness upstream is a dependency-free Node script in a ConfigMap. It needs no image build.
- S-0054 (Rust JWT crate, outside this epic) stays where it is. It also writes to the developer guide, and a trial merge settles that.

## Proposals

- Add one story, only if TH-0105 is answered with the alternative: portcullis closes a connection when its handshake's session JWT expires, and at an optional `websocket.maxAge`, after S-0055. I will draft it then.
- No splits, merges, or drops.

### 2026-11-28T04:55:32Z planner-E-0006
Update after TH-0105.

## The decisions

- Session end: portcullis keeps a connection open after its session ends, as recommended. S-0057 and S-0059 were written to that answer, so no story is added and none changes.
- Cost of delay: each story's value is `flai cod`'s share of your 2000 USD a week.

| Story | Value (USD a week) |
|-------|--------------------|
| S-0055 | 504.20 |
| S-0056 | 252.10 |
| S-0057 | 378.15 |
| S-0058 | 756.30 |
| S-0059 | 109.24 |

## A mistake, corrected

At 04:54:17 I overwrote the values you set at 04:54:06. I had read your new inputs but not yet your TH-0105 entry. My values were 800, 500, 300, 250, and 150: I weighted S-0055 and S-0056 above the forecast share. By then the stories were finalized.

I restored your figures within minutes, and each story's `### Planning` now gives them as yours. One trace is left: each value's `by` stamp now reads planner-E-0006, not alex. Run `flai edit S-nnnn --cost-of-delay-value <value>` yourself if you want the stamp back.

My own view, for you to take or leave: S-0058 ranks highest by value only because it takes longest. It proves the epic in the harness but unblocks no application. S-0055 and S-0056 are what spotter needs.

### 2026-11-28T23:47:44Z alex
Resolved: S-0059 was accepted
