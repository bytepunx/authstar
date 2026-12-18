---
id: I-0117
title: lookout's RabbitMQ integration spec fails in its setup under host load, then afterAll throws on an undefined app
class: defect
status: open
count: 1
cost: 2m
first_reported: 2026-12-18T21:28:08Z
last_reported: 2026-12-18T21:28:08Z
updated: 2026-12-18T21:28:08Z
---

# I-0117 lookout's RabbitMQ integration spec fails in its setup under host load, then afterAll throws on an undefined app

## Description
lookout's RabbitMQ integration spec fails in its setup under host load, then afterAll throws on an undefined app

## Instances

### 2026-12-18T21:28:08Z
Story: S-0114.
S-0114's flai test ran six integration tiers one after another. lookout-integration failed: spec/integration/events.integration.spec.ts, `POST /events -- real RabbitMQ`, 4 tests skipped, and afterAll threw "TypeError: Cannot read properties of undefined (reading 'close')" at `await app.close()` (line 41). So beforeAll had failed before it assigned `app`, and its own error was hidden behind afterAll's. A run of the same tier minutes later passed in 39 s. S-0114 changes no lookout file. The cause is not confirmed. It is likely the broker container's startup wait under load, as I-0098 describes for chronicle. afterAll should also guard what beforeAll may not have set, so that the setup error is the one reported.

## Remediation
