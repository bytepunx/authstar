---
id: I-0069
title: "Golden-path step 4c intermittently fails: keep answers checkout.session.completed with 500 \"consequent call timed out and was abandoned\", and tower never gets the plan role"
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-12-03T21:28:12Z
last_reported: 2026-12-03T21:28:12Z
updated: 2026-12-06T07:58:44Z
---

# I-0069 Golden-path step 4c intermittently fails: keep answers checkout.session.completed with 500 "consequent call timed out and was abandoned", and tower never gets the plan role

## Description
Golden-path step 4c intermittently fails: keep answers checkout.session.completed with 500 "consequent call timed out and was abandoned", and tower never gets the plan role

## Instances

### 2026-12-03T21:28:12Z
Story: S-0068.
S-0068's kluster checks at c920923 (log ~/.flai/serve/checks/S-0068-20261203T211455Z.log) failed 32 passed, 2 failed. Through portcullis, checkout.session.completed got HTTP 500 {"message":"consequent call timed out and was abandoned"}, and tower's account did not hold chronicle:golden-path-pro within 90s of the webhook. S-0068 changes only chart/, docs, and design, none of which the harness deploys. The same commit's re-run (S-0068-20261203T212450Z.log) passed step 4c. This resembles closed I-0056 and I-0059/I-0064 (consequent timeouts) and may share a cause with them.

## Remediation

Story S-0076 remediates this issue, created from it at 2026-12-03T22:12:29Z.
Closed 2026-12-06T07:58:44Z: S-0076 (TH-0159): keep now marks a new subscription activationPending until converted-to-paid and the grants are published. An activation that finds the mark set, with the entitlement granted, publishes them, so a redelivery completes a grant that the 10 s bound or the 20 s deadline cut off after subscription.create. keep/spec/behavior/webhook-partial-activation.spec.ts reproduces it three ways, and fails against main's webhooks.ts. Golden-path step 4c now redelivers on a 500, as Stripe does, logging each 500 as a NOTE. Two checks runs on s-0076 at 90cfa89 passed 33/33, step 4c on try 1. Keep did not restart in either run, so the 500 was not exercised live.
