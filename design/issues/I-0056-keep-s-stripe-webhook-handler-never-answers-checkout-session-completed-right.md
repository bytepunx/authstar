---
id: I-0056
title: Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails
class: defect
status: open
count: 1
cost: 30m
first_reported: 2026-11-28T06:11:04Z
last_reported: 2026-11-28T06:11:04Z
updated: 2026-11-28T22:01:16Z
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
