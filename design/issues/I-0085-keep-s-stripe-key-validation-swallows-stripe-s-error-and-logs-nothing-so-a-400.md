---
id: I-0085
title: Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed
class: defect
status: closed
count: 2
cost: 13m
first_reported: 2026-12-07T23:26:58Z
last_reported: 2026-12-08T21:20:31Z
updated: 2026-12-16T03:04:06Z
---

# I-0085 Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed

## Description
Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed

## Instances

### 2026-12-07T23:26:58Z
Story: S-0097.
S-0097's kluster checks at 93784043 (log ~/.flai/serve/checks/S-0097-20261207T232236Z.log) failed 25 passed, 4 failed, all in golden-path step 4c. The first failure was web's billing settings: keep's PATCH /tenants/acme/stripe-config answered 400 after 2026 ms. The plan mapping, upgrade-page plan, and checkout failures followed from it. Keep's log has only the request lines and a slow-request line for that request: validateApiKey (keep/src/lib/stripe-client.ts) catches every error from balance.retrieve() and returns false, logging nothing. From keep's pod, an unauthenticated fetch of `https://api.stripe.com/v1/balance` answered 401, so egress to Stripe worked. S-0088 and S-0092 passed the same step at 23:01 and 23:06 with the same host key. So the cause was outside S-0097, which changes only tower/spec/behavior/slow-request-log.spec.ts, but which Stripe error it was cannot be told. Recommendation: log the Stripe error's type, code, and statusCode at warn in validateApiKey, and answer 502 rather than 400 when Stripe did not answer 401.

### 2026-12-08T21:20:31Z
Story: S-0096.
S-0096's first kluster checks run at 054f6bf failed golden-path step 4c: web's billing settings answered 400 "keep rejected this key", then the scenario's own Stripe call (`stripe_api GET /prices`) exited curl 60, a TLS peer-certificate failure. The host reached api.stripe.com cleanly a minute later, and a second checks run at the same commit passed. So the 400 was most likely keep's Stripe call failing on the same transient TLS error, which keep's validation reported as a rejected key. S-0096 changes no runtime code (only npm test's pretest and scripts/).

## Remediation

Story S-0105 remediates this issue, created from it at 2026-12-08T00:01:32Z.
Closed 2026-12-16T03:04:06Z: Fixed by S-0105. keep's validateApiKey now answers valid, rejected (Stripe's authentication error, HTTP 401), or failed (any other error: timeout, connection, TLS, rate limit, 5xx), carrying Stripe's error type, code, and statusCode. PATCH /tenants/{tenantSlug}/stripe-config logs a non-valid check at warn as 'stripe secret key check did not pass' with tenantSlug, outcome, stripeErrorType, stripeErrorCode, and stripeStatusCode, never the key; it answers 400 for a refused key and 502 for a failed call, storing nothing. web's billing settings form says keep could not reach Stripe for a keep 5xx instead of saying the key was rejected. docs/operators/index.md documents both answers and the warn line.
