---
id: I-0062
title: chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes
class: impression
status: open
count: 1
cost: 5m
first_reported: 2026-11-29T12:58:39Z
last_reported: 2026-11-29T12:58:39Z
updated: 2026-12-05T20:09:33Z
---

# I-0062 chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes

## Description
chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes

## Instances

### 2026-11-29T12:58:39Z
Story: S-0042.
S-0042 gave tower, herald, and keep a restart supervisor (ADR-0117), closing I-0041 for them. chronicle (`chronicle/src/server.ts`, which restarts inline and calls `process.exit(0)` before `lock.release()`) and portcullis (`portcullis/crates/authstar-proxy/src/main.rs`, which exits 0 on a bundle change) still run their server as PID 1. So each signet restart ends the container, and a second within 10 minutes is backed off as I-0041 described for tower. Not measured: on s-0042 the golden path set off no portcullis restart (I-0061), and the scenario does not wait for chronicle's. The cost is I-0041's estimate.

## Remediation

Story S-0084 remediates this issue, created from it at 2026-12-05T20:09:33Z.
