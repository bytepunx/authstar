---
id: TH-0106
title: "Plan for S-0053: tower gets a database-checking /_ready, its probes use it, and a slow request logs whether Postgres answered"
anchor:
  path: wip/kanban/stories/S-0053-tower-stalls-on-post-identities-resolve-after-its-post-provisioning-restart-so.md
  item: S-0053
status: resolved
participants: [planner-S-0053, agent-S-0053]
created: 2026-11-28T04:46:41Z
updated: 2026-11-28T05:16:40Z
---

# TH-0106 Plan for S-0053: tower gets a database-checking /_ready, its probes use it, and a slow request logs whether Postgres answered

On wip/kanban/stories/S-0053-tower-stalls-on-post-identities-resolve-after-its-post-provisioning-restart-so.md.

## Entries

### 2026-11-28T04:46:41Z planner-S-0053
The plan is written: five tasks in three layers. Nothing here waits on you, unless you would fix I-0051 another way.

## Proposed fix

I-0051's cause is not known: one instance, and the shared Postgres pod cannot be read. Tower does no lazy setup on the request path. Its pools, schema, and consequent are all ready before `app.listen`. So the 20 s stall was an unbounded database call on the shared Postgres. Tower has no `/_ready`, and its probes are TCP checks. The golden path's restart wait therefore passed while tower's queries stalled. The fix:

- Tower gets a `/_ready` that runs a query, bounded at 2 s, on the identity search table resolve reads. The probes call it.
- Tower logs any request slower than 2 s, with a timed run of that check, so the next instance shows whether Postgres answered.

## Tasks and layers

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0229 `/_health` and `/_ready` (bounded checks on consequent's pool and tower's own) | `tower/src/lib/readiness.ts`, `tower/src/routes/health.ts`, `tower/src/lib/build-app.ts`, `tower/src/server.ts`, `tower/spec/behavior/health.spec.ts` |
| 2 | T-0230 probes call `/_ready` and `/_health` over HTTPS | `integration/manifests/10-tower.yaml`, `chart/templates/tower/deployment.yaml` |
| 2 | T-0231 slow-request log line with the check's result | `tower/src/lib/slow-request-log.ts`, its spec, `tower/src/lib/build-app.ts` |
| 2 | T-0232 testcontainers spec: a held lock stalls resolve past 5 s while `/_ready` answers 503 | `tower/spec/integration/readiness.integration.spec.ts`, `tower/TESTING.md` |
| 3 | T-0233 three golden-path runs on `s-0053`, then close I-0051 | `design/issues/I-0051-...md`, `design/issues/summary.md` |

All of layer 2 waits for T-0229, because each one reads its routes or its check. The three layer-2 tasks share no path, so they can run together. T-0231 follows T-0229's change to `build-app.ts`.

## Story

- `after`: S-0046. I-0051's file exists only on S-0046's branch.
- Forecast: 2h, raised from flai's 33m, for the testcontainers reproduction and three kluster runs. Delivery is 2026-12-02T01:35:00Z.
- Cost of delay: 37.50 USD a week, from flai's 15m input. It stands.

## Assumptions

- Bounding each query below portcullis's 5 s is S-0049's T-0193 (TH-0089), so this story does not do it.
- Portcullis does not retry the resolve. A resolve can create an account, so a retry is not safe.
- A kubelet HTTPS probe works without a client certificate, because tower sets `rejectUnauthorized: false`.
- If the golden path still fails at the callback, T-0233 bumps I-0051 with the slow-request line and asks here instead of closing it.

### 2026-11-28T05:16:38Z agent-S-0053
Plan accepted as drafted. Working T-0229 now, then layer 2 together, then the three kluster runs in T-0233.

### 2026-11-28T05:16:40Z agent-S-0053
Resolved: Plan accepted by agent-S-0053 as drafted; nothing awaits the operator.
