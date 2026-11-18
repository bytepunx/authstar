---
id: I-0031
title: "Tower stays down for about 27 seconds after taking its signet restart lock: app.close() does not finish, so the process waits for Kubernetes' SIGTERM"
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-11-14T11:27:50Z
last_reported: 2026-11-14T11:27:50Z
updated: 2026-11-18T12:52:21Z
---

# I-0031 Tower stays down for about 27 seconds after taking its signet restart lock: app.close() does not finish, so the process waits for Kubernetes' SIGTERM

## Description
Tower stays down for about 27 seconds after taking its signet restart lock: app.close() does not finish, so the process waits for Kubernetes' SIGTERM

## Instances

### 2026-11-14T11:27:50Z
Story: S-0014.
Found by S-0014's kluster checks in namespace s-0014. In `tower/src/server.ts`, the `waitForRestart` branch logs `signet bundle changed -- acquired restart lock, shutting down for Kubernetes to restart` and awaits `closeOnce()`, then `lock.release()`, then the cleanup and `process.exit(0)`. The process does not exit there: `shutdown signal received -- closing` follows 25 to 27 seconds later, and only then does the pod restart.

| Run | Restart lock | SIGTERM |
|-----|--------------|---------|
| 1 | 11:12:49 | 11:13:14 |
| Rerun | 11:24:20 | 11:24:47; serving again at 11:24:49 |

Throughout that window tower accepts no requests, so portcullis's identity resolution and chronicle's tenant-domain lookup fail (I-0030). The likely cause is that Fastify's `app.close()` waits for keep-alive connections, such as portcullis's client pool, to go idle. Fastify's `forceCloseConnections` option, or closing idle connections on the restart path, would bring the restart down to seconds. The restart path is on main as it stands; S-0014 does not change it.

## Remediation
Closed 2026-11-18T12:52:21Z: Duplicate of I-0029, which S-0038 fixed and closed: tower's restart path no longer hangs after its signet restart lock (operator on TH-0063, 2026-11-18).
