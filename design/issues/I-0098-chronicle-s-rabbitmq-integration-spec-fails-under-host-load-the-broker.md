---
id: I-0098
title: "chronicle's RabbitMQ integration spec fails under host load: the broker container logs no \"Server startup complete\" within testcontainers' 30 s wait"
class: defect
status: open
count: 1
cost: 10m
first_reported: 2026-12-09T01:32:58Z
last_reported: 2026-12-09T01:32:58Z
updated: 2026-12-15T23:58:25Z
---

# I-0098 chronicle's RabbitMQ integration spec fails under host load: the broker container logs no "Server startup complete" within testcontainers' 30 s wait

## Description
chronicle's RabbitMQ integration spec fails under host load: the broker container logs no "Server startup complete" within testcontainers' 30 s wait

## Instances

### 2026-12-09T01:32:58Z
Story: S-0099.
S-0099's close-out at ec07a30 stopped at chronicle-integration: spec/integration/rabbitmq.integration.spec.ts failed in beforeAll with `Log message "Server startup complete" not received after 30000ms` (testcontainers log-wait-strategy), its 3 tests skipped. S-0099 changes no chronicle spec or RabbitMQ code; the host was running several namespace deploys and close-outs at once. S-0100 (in progress) gives this spec S-0087's broker helper with a 90 s startup timeout, which should close this. I-0067 was herald's twin, now closed.

## Remediation

Story S-0120 remediates this issue, created from it at 2026-12-15T23:58:25Z.
