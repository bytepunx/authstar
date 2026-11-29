---
id: I-0056
title: Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails
class: defect
status: closed
count: 1
cost: 30m
first_reported: 2026-11-28T06:11:04Z
last_reported: 2026-11-28T06:11:04Z
updated: 2026-11-29T07:24:19Z
---

# I-0056 Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails

## Description
Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails

## Instances

### 2026-11-28T06:11:04Z
Story: S-0043.
S-0043's review checks run on s-0043, at f41842e (log ~/.flai/serve/checks/S-0043-20261128T060603Z.log), failed only at step 4c. The FAIL line was "checkout.session.completed through portcullis (HTTP 502): {"error":"upstream unavailable"}"; 24 checks passed. Keep had restarted in place under signet's restart lock at 06:07:58Z, after step 4c set its Stripe key. 14s later, at 06:08:12Z, keep logged "incoming request" for POST /_authstar/webhooks/stripe (req-4) and never logged "request completed". Portcullis gave up about 30s later with the 502. The handler had done its write: at 06:08:56Z /me/subscription answered the subscription as active, and tower's grant passed. At 06:08:59Z the next webhook, customer.subscription.deleted (req-8), completed in 27ms. So the handler hangs after its write, most likely on an outbound call such as the entitlement message to tower over RabbitMQ, on the first webhook after the restart. Between them keep answered /me/subscription 503 "degraded" twice (req-5, req-6), so portcullis also could not reach tower at 06:08:47Z. The same scenario passed on s-0043 at d353119 an hour earlier. S-0043 changes only the scenario's failure logging, and this run's trap never fired.

## Remediation

Story S-0061 remediates this issue, created from it at 2026-11-28T22:01:16Z.
Closed 2026-11-29T07:24:19Z: S-0061, as the operator chose on TH-0119: every consequent.handle on keep's webhook path, the entitlement sequence's increment included, now waits at most 10 s (keep/src/lib/bounded-handle.ts). A call that does not settle by then answers 500 and keep logs its actor type and command, so Stripe redelivers instead of portcullis giving up with a 502 and nothing in keep's log. keep/spec/behavior/webhook-hung-call.spec.ts pins it: a never-settling stripeEvent.record answers 500 within the bound, and the redelivery answers 200 and publishes converted-to-paid once. keep/src/lib/slow-request-log.ts names the route of any request past 2 s. The hang did not reproduce against real Postgres (keep/spec/integration/webhook-after-restart.integration.spec.ts) or in four kluster runs. Two of those ran at 5aad2ab and passed step 4c: keep restarted at 07:19:35Z and its next webhook answered 200 in 497 ms, and the rerun's answered in 177 ms, with no slow-request or timeout line. The leading hypothesis for the root cause is I-0059, haberdasher's hash queue never settling its caller, whose fix is outside this repository.
