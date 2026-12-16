---
id: T-0442
type: task
nature: remediation
title: web's billing settings form says keep could not reach Stripe when keep answers 5xx, not that keep rejected the key
status: done
parent: S-0105
owner: bytepunx
created: 2026-12-09T00:17:06Z
updated: 2026-12-16T03:01:59Z
transitions:
  - to: ready
    at: 2026-12-16T02:58:18Z
    by: agent-S-0105
  - to: in-progress
    at: 2026-12-16T02:58:18Z
    by: agent-S-0105
  - to: done
    at: 2026-12-16T03:01:59Z
    by: agent-S-0105
stream: S-0105
tags: [web]
touches: [web/src/routes/(admin)/billing/stripe-config/+page.server.ts, web/spec/behavior/billing-stripe-config.spec.ts]
usage:
  source: log
  seconds: 221
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 13
      output: 1511
      cache_read: 1144092
      cache_write: 15195
      cost: 0.3771
---
# T-0442 web's billing settings form says keep could not reach Stripe when keep answers 5xx, not that keep rejected the key

## Work

- In `web/src/routes/(admin)/billing/stripe-config/+page.server.ts`, keep `fail(400)` with "keep rejected this key" for a keep 4xx. For a keep 5xx, keep `fail(502)` but say that the key could not be checked with Stripe and to try again.
- In `web/spec/behavior/billing-stripe-config.spec.ts`, assert each message: a keep 400 gives the rejected-key text, and a keep 502 gives the could-not-check text.

Waits for no task: the status codes it maps already exist, and keep's 502 is a 5xx web handles today.

## Done when

- A keep 502 on the set action shows a form error that does not say the key was rejected, and a spec shows it.
- A keep 400 still shows the rejected-key error, and a spec shows it.
- `flai test` passes on the web paths this task changes.

## Notes
