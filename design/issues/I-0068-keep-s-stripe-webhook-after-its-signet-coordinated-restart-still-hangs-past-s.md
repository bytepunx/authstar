---
id: I-0068
title: Keep's Stripe webhook after its signet-coordinated restart still hangs past S-0061's 10 s bound, so portcullis answers 502 and golden-path step 4c fails
class: defect
status: open
count: 1
cost: 15m
first_reported: 2026-12-03T21:13:25Z
last_reported: 2026-12-03T21:13:25Z
updated: 2026-12-03T21:27:14Z
---

# I-0068 Keep's Stripe webhook after its signet-coordinated restart still hangs past S-0061's 10 s bound, so portcullis answers 502 and golden-path step 4c fails

## Description
Keep's Stripe webhook after its signet-coordinated restart still hangs past S-0061's 10 s bound, so portcullis answers 502 and golden-path step 4c fails

## Instances

### 2026-12-03T21:13:25Z
Story: S-0069.
I-0056 again, after S-0061 closed it. S-0069's kluster checks ran at c2833be (log ~/.flai/serve/checks/S-0069-20261203T210907Z.log) and failed only at step 4c; 33 checks passed. The FAIL line was "checkout.session.completed through portcullis (HTTP 502): {"error":"upstream unavailable"}". Keep had restarted under signet's restart lock at 21:10:33Z, after step 4c set its Stripe key. The webhook went at 21:10:43Z, and portcullis gave up about 31 s later. S-0061's bound should have made keep answer 500 within 10 s, but portcullis got no answer. The handler's write landed anyway: keep answered the subscription active at 21:11:37Z, and tower held the role. S-0069 changes only chart/ and design/system/overview.md, which the kluster deploy does not install (D-0115). The suspected cause is still I-0059, haberdasher's hash queue.

## Remediation

Story S-0075 remediates this issue, created from it at 2026-12-03T21:27:14Z.
