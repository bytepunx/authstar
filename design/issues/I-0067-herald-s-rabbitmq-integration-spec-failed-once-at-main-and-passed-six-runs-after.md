---
id: I-0067
title: Herald's RabbitMQ integration spec failed once at main and passed six runs after
class: impression
status: open
count: 1
cost: 2m
first_reported: 2026-12-02T18:01:50Z
last_reported: 2026-12-02T18:01:50Z
updated: 2026-12-05T20:09:34Z
---

# I-0067 Herald's RabbitMQ integration spec failed once at main and passed six runs after

## Description
Herald's RabbitMQ integration spec failed once at main and passed six runs after

## Instances

### 2026-12-02T18:01:50Z
Story: S-0064.
T-0270 ran each testcontainers suite at main through scripts/integration.sh. herald's first run failed spec/integration/rabbitmq.integration.spec.ts ("herald -- real RabbitMQ": 7 passed, 4 skipped, which looks like a setup failure in that file); the next six runs passed 11/11. The error text was not captured. Now that herald-integration is a test tier (S-0064), a flaky container start would stop a close-out that selects it.

## Remediation

Story S-0087 remediates this issue, created from it at 2026-12-05T20:09:34Z.
