---
id: I-0075
title: Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s
class: defect
status: open
count: 1
cost: 45m
first_reported: 2026-12-04T22:27:03Z
last_reported: 2026-12-04T22:27:03Z
updated: 2026-12-05T19:35:56Z
---

# I-0075 Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s

## Description
Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s

## Instances

### 2026-12-04T22:27:03Z
Story: S-0071.
S-0071, 2026-12-04: s-0071's checks at 045fb46e failed 11 steps with 403s ("operator bearer token required", "missing required permission: analytics:read") while the operator ran the golden path into authstar. Both runs used the fixed ports 19443, 19080, and the rest. The checks' kubectl could not bind them, but the readiness probe reached the operator's forwards, so s-0071's checks spoke to authstar's services with s-0071's tokens; s-0071's tower logged none of their requests. Fixed on S-0071 (fd2b8bb2): port_forward takes the first free local port and waits for kubectl's own "Forwarding from" line. The next checks passed 33/0 with all seven default ports held.

## Remediation

Story S-0080 remediates this issue, created from it at 2026-12-05T19:35:56Z.
