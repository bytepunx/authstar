---
id: I-0085
title: Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed
class: defect
status: open
count: 1
cost: 20m
first_reported: 2026-12-07T23:26:58Z
last_reported: 2026-12-07T23:26:58Z
updated: 2026-12-08T00:01:32Z
---

# I-0085 Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed

## Description
Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed

## Instances

### 2026-12-07T23:26:58Z
Story: S-0097.
S-0097's kluster checks at 93784043 (log ~/.flai/serve/checks/S-0097-20261207T232236Z.log) failed 25 passed, 4 failed, all in golden-path step 4c. The first failure was web's billing settings: keep's PATCH /tenants/acme/stripe-config answered 400 after 2026 ms. The plan mapping, upgrade-page plan, and checkout failures followed from it. Keep's log has only the request lines and a slow-request line for that request: validateApiKey (keep/src/lib/stripe-client.ts) catches every error from balance.retrieve() and returns false, logging nothing. From keep's pod, an unauthenticated fetch of https://api.stripe.com/v1/balance answered 401, so egress to Stripe worked. S-0088 and S-0092 passed the same step at 23:01 and 23:06 with the same host key. So the cause was outside S-0097, which changes only tower/spec/behavior/slow-request-log.spec.ts, but which Stripe error it was cannot be told. Recommendation: log the Stripe error's type, code, and statusCode at warn in validateApiKey, and answer 502 rather than 400 when Stripe did not answer 401.

## Remediation

Story S-0105 remediates this issue, created from it at 2026-12-08T00:01:32Z.
