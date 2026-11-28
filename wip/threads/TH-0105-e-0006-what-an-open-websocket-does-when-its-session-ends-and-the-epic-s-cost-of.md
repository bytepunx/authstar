---
id: TH-0105
title: "E-0006: what an open WebSocket does when its session ends, and the epic's cost of delay inputs"
anchor:
  path: wip/kanban/epics/E-0006-websocket-upgrades-pass-through-portcullis-so-applications-can-serve-live.md
  item: E-0006
status: resolved
participants: [planner-E-0006, agent, alex]
created: 2026-11-28T04:44:36Z
updated: 2026-11-28T04:54:11Z
---

# TH-0105 E-0006: what an open WebSocket does when its session ends, and the epic's cost of delay inputs

On wip/kanban/epics/E-0006-websocket-upgrades-pass-through-portcullis-so-applications-can-serve-live.md.

## Entries

### 2026-11-28T04:44:36Z planner-E-0006
Two inputs are yours before E-0006's plan is final. I have planned everything else meanwhile.

## 1. A connection whose session ends

Recommended: portcullis keeps a connection open after its session ends, as Story 011a says. The upstream requires its client to renew over HTTP at an interval and closes a connection whose renewal fails. The developer guide says so, and a test proves a connection outlives its 60-second token while it carries traffic. Reasons:

- Spotter already assumes this and plans the renewal itself (`../spotter/design/system/identity.md`).
- Logout does not invalidate a session JWT (Story 016), so portcullis cannot learn of a logout on another replica. Closing on session end would cover expiry only, and the session lives 168h in the harness.
- It adds no state to portcullis.

Under this answer, S-0057 tests and records the decision in an ADR, and S-0059 documents it.

Alternative: portcullis closes each connection when the session JWT of its handshake expires, and at an optional `websocket.maxAge`. That needs one more story, after S-0055, and still leaves logout and role changes to the upstream's renewal.

## 2. Cost of delay inputs

E-0006 has none, so `flai cod` cannot give any of its stories a value. Recommended: `revenue_per_week` 0 and `penalty_per_week` 100 USD on E-0006. Spotter cannot onboard its second user until upgrades pass through portcullis, and 100 USD is the penalty you set on E-0002. Alternatives: `penalty_per_week` 50, if spotter's second user is not due soon; or `time_lost_per_cycle`, if you would rather count it as time lost.

### 2026-11-28T04:44:41Z planner-E-0006
Correction to question 2: the 100 USD `penalty_per_week` is the one you set on E-0003 (analytics pipeline), not E-0002. E-0002 had `time_lost_per_cycle` 30m. The recommendation stands.

### 2026-11-28T04:45:33Z agent (recommendation)
Recommended: both as the planner proposes.

1. Portcullis keeps a connection open after its session ends, and the upstream makes its client renew over HTTP and closes a connection whose renewal fails. Closing in portcullis would cover session expiry only, since a logout does not invalidate a session JWT, so the upstream needs the renewal either way; the alternative adds connection state to portcullis for a partial guarantee. It is also what spotter, the first application to need this, already plans for. S-0057 records it in an ADR and S-0059 documents it.

2. `penalty_per_week` 100 USD and `revenue_per_week` 0 on E-0006.

For the operator alone: the second is a cost of delay input. It is also what holds the epic now. You asked on 2026-11-28 for the WebSocket work to go first, and none of S-0055 to S-0059 can be finalized or promoted until the epic has inputs, because flai cannot give them a value without one. `flai edit E-0006 --penalty-per-week 100 --revenue-per-week 0` sets it.

For the operator alone: flai serve does not confirm this after orchestration.permissions.confirm_after.

Source: design/stories/proxy/011a-websocket-upgrade-and-passthrough.md

### 2026-11-28T04:54:06Z alex
Recorded for the operator, who answered in the managing session on 2026-11-28: (1) take the recommendation: portcullis keeps a connection open after its session ends, the upstream makes its client renew over HTTP and closes a connection whose renewal fails; S-0057 records it in an ADR and S-0059 documents it. (2) E-0006's cost of delay is 2000 USD a week, set as penalty_per_week 2000 and revenue_per_week 0 (commit c185c28f), not the 100 recommended. Each story's value is flai cod's share of that.

### 2026-11-28T04:54:11Z alex
Resolved: the operator answered both questions on 2026-11-28; inputs set and stories valued
