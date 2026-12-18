---
id: I-0098
title: "chronicle's RabbitMQ integration spec fails under host load: the broker container logs no \"Server startup complete\" within testcontainers' 30 s wait"
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-12-09T01:32:58Z
last_reported: 2026-12-09T01:32:58Z
updated: 2026-12-18T21:50:22Z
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
Closed 2026-12-18T21:50:22Z: S-0120 confirmed that S-0100's fix holds, so no code changed. S-0100 (a86523a3, accepted 2026-12-16) starts chronicle's broker through `chronicle/spec/lib/rabbitmq-broker.ts`, with a 90 s startup timeout in place of `@testcontainers/rabbitmq`'s 30 s, and `chronicle/spec/behavior/rabbitmq-broker.spec.ts` reproduces the 30 s default. On 2026-12-18 at main 46aeee6c, chronicle-integration passed 5 of 5 runs, at host load average 13–21 on 24 cores. Two of them ran beside herald's and keep's integration tiers and their brokers. Broker starts took 23.6–29.3 s: the loaded runs came within 1 s of the old 30 s bound and used under a third of the 90 s one. The behaviour spec passed in each run. T-0499's runs are in S-0120's narrative, under Decisions.
