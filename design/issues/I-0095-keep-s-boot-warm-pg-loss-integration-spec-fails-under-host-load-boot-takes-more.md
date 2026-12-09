---
id: I-0095
title: "keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)"
class: defect
status: open
count: 1
cost: 10m
first_reported: 2026-12-09T00:19:28Z
last_reported: 2026-12-09T00:19:28Z
updated: 2026-12-09T00:19:28Z
---

# I-0095 keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)

## Description
keep's boot-warm-pg-loss integration spec fails under host load: boot takes more attempts than it expects, as herald's boot-seed-pg-loss does (I-0080)

## Instances

### 2026-12-09T00:19:28Z
Story: S-0100.
S-0100's T-0416 ran the keep-integration tier 9 times at host load average 44–91, some runs beside chronicle's integration tier. 4 runs failed, each in keep/spec/integration/boot-warm-pg-loss.integration.spec.ts (S-0101), a file S-0100 does not touch: line 199 (boot took 3 attempts), line 186 twice (2 attempts where 1 was expected), and line 165 (warmStores threw a search-adapter error, not StoreUnavailableError). The RabbitMQ file S-0100 changed passed every run that reached it. Same shape as herald's I-0080 (S-0103).

## Remediation
