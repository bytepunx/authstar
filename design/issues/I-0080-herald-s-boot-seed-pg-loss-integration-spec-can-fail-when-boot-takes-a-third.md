---
id: I-0080
title: "Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped"
class: defect
status: open
count: 1
cost: 5m
first_reported: 2026-12-07T01:57:54Z
last_reported: 2026-12-07T01:57:54Z
updated: 2026-12-07T20:01:47Z
---

# I-0080 Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped

## Description
Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped

## Instances

### 2026-12-07T01:57:54Z
Story: S-0087.
S-0087's T-0363 ran `scripts/integration.sh herald` 10 times; run 8 failed `spec/integration/boot-seed-pg-loss.integration.spec.ts` > "boots on a later attempt and seeds the built-in template once, where the drop crashed herald" with `error: event trigger "drop_connection_on_template_store" does not exist` at `bootConsequent src/lib/boot-consequent.ts:56` (the injected sleep) from the spec's line 138. The spec's sleep runs `DROP EVENT TRIGGER drop_connection_on_template_store` (LET_TEMPLATE_STORE_THROUGH) before every retry, so when boot needs a third attempt under host load (load average 18–25), the second sleep drops a trigger that is already gone. Likely fix: `DROP EVENT TRIGGER IF EXISTS`, or drop it only once. The RabbitMQ file passed in that run. Log: the worktree's bin/S-0087/t0363-08.log.

## Remediation

Story S-0103 remediates this issue, created from it at 2026-12-07T20:01:47Z.
