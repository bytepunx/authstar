---
id: I-0062
title: chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes
class: impression
status: closed
count: 1
cost: 5m
first_reported: 2026-11-29T12:58:39Z
last_reported: 2026-11-29T12:58:39Z
updated: 2026-12-06T09:09:11Z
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
Closed 2026-12-06T09:09:11Z: Fixed by S-0084 (ADR-0121): chronicle and portcullis now run a restart supervisor as PID 1, as tower, herald, and keep do (ADR-0117). Each server exits 75 on a signet restart, after a 2s bounded lock release in chronicle's case, and the supervisor starts it again in the same container. chronicle's image runs node dist/restart-supervisor.js; portcullis's runs /portcullis-supervisor /portcullis from the new authstar-supervisor crate. Live on s-0084 at 45f04454, a redeploy over running pods restarted chronicle in its container: restart count 0, no BackOff event, about 4.1s from its lock line to its next listening line. portcullis began no restart there, because its signet client never acquires the lock (I-0061, I-0078); its restart is covered by authstar-supervisor's tests and will show live once S-0083 lands.
