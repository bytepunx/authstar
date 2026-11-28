---
id: D-0091
title: "Tower's readiness probe calls /_ready, which bounds a read of identity_search and a SELECT 1 at 2 s; its liveness and startup probes call /_health, so a slow warm-up never kills it"
kind: decision
sources: [S-0053, T-0230, I-0051]
topics: [tower, kluster, integration, node]
paths: [tower/src/lib/readiness.ts, tower/src/routes/health.ts, integration/manifests/10-tower.yaml, chart/templates/tower/deployment.yaml, tower/src/lib/slow-request-log.ts]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0091 Tower's readiness probe calls /_ready, which bounds a read of identity_search and a SELECT 1 at 2 s; its liveness and startup probes call /_health, so a slow warm-up never kills it

Tower serves two probe routes since S-0053. `/_ready` answers only once a read of `identity_search` and a `SELECT 1` both return within 2 s, so the golden path's wait for tower's restart passes only once Postgres answers tower. `/_health` says only that the process serves.

`integration/manifests/10-tower.yaml` and `chart/templates/tower/deployment.yaml` both point the readiness probe at `/_ready` and the liveness and startup probes at `/_health`, all over HTTPS. S-0053's narrative records why the startup probe was added: "T-0230 adds a startupProbe on /_health as well, since the warm-up can hold startup before the port opens and liveness should not kill a slow start" (the warm-up is D-0090's).

The narrative also records the limit: "Readiness cannot rescue a stall that starts after tower is Ready, since tower runs one replica." For that case tower logs a `slow request` line for any request slower than 2 s, with a timed readiness check, so a further stall shows whether Postgres answered (`tower/src/lib/slow-request-log.ts`).

Source: S-0053 (`wip/archive/agents/S-0053.md` § Decisions), T-0230, I-0051 § Remediation.
