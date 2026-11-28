---
id: S-0053
type: story
nature: remediation
title: Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500
status: done
owner: alex
created: 2026-11-28T04:36:13Z
updated: 2026-11-28T21:51:57Z
transitions:
  - to: ready
    at: 2026-11-28T04:53:00Z
    by: alex
  - to: in-progress
    at: 2026-11-28T05:15:51Z
    by: agent-S-0053
  - to: review
    at: 2026-11-28T06:37:24Z
    by: agent-S-0053
  - to: done
    at: 2026-11-28T21:51:57Z
    by: alex
tags: [tower, kluster]
topics: [telemetry, testing, kluster]
touches: [tower/src/lib/readiness.ts, tower/src/routes/health.ts, tower/src/lib/build-app.ts, tower/src/server.ts, tower/spec/behavior/health.spec.ts, tower/src/lib/slow-request-log.ts, tower/spec/behavior/slow-request-log.spec.ts, tower/spec/integration/readiness.integration.spec.ts, tower/TESTING.md, integration/manifests/10-tower.yaml, chart/templates/tower/deployment.yaml, design/issues/I-0051-tower-stalls-on-post-identities-resolve-after-its-post-provisioning-restart-so.md, design/issues/summary.md, design/issues/I-0055-tower-s-testcontainers-integration-specs-run-in-no-test-tier-so-flai-test-and.md]
after: [S-0046]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 4907
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 3
      hand_edits: 1
      work: 101
  models:
    - model: claude-opus-5-5
      input: 318
      output: 66058
      cache_read: 26163730
      cache_write: 288429
      cost: 8.62
  strategic:
    - kind: planner
      seconds: 268
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 24
          output: 11865
          cache_read: 610922
          cache_write: 80071
          cost: 0.0221
        - model: claude-opus-5-5
          input: 130
          output: 22230
          cache_read: 7411586
          cache_write: 196874
          cost: 3.5952
    - kind: orchestrator
      seconds: 103
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 62
          output: 403
          cache_read: 1921037
          cache_write: 297145
          cost: 2.4054
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-11-28T04:36:13Z
  value: 37.5
  by: planner-S-0053
  at: 2026-11-28T04:46:27Z
forecast:
  duration: 2h
  delivery: 2026-12-04T14:31:00Z
  basis: "Its own forecast of 2h; 4th in the pull order with an in-progress limit of 4, behind S-0043, S-0048, S-0055, S-0056, S-0057, S-0058 and S-0059."
  by: flai
  at: 2026-11-28T05:14:09Z
finalized:
  by: alex
  at: 2026-11-28T04:53:00Z
---
# S-0053 Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500

## Goal

This story remediates [I-0051](../../../design/issues/I-0051-tower-stalls-on-post-identities-resolve-after-its-post-provisioning-restart-so.md), "Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0051 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0051 is closed with `flai issue close I-0051 --reason` saying what fixed it

## Tasks
- T-0229 Tower serves /_health and /_ready, and /_ready answers 503 within 2s when a query on the tables resolve reads does not finish
- T-0230 Tower's readiness and liveness probes call /_ready and /_health over HTTPS, in the harness manifest and the chart
- T-0231 Tower logs a request slower than 2s with a timed readiness check, so the next stall shows whether Postgres or tower waited
- T-0232 An integration spec reproduces I-0051 against real Postgres: a held lock stalls resolve past 5s while /_ready answers 503 within its bound
- T-0233 Verify the golden path's login on a fresh s-0053 deploy and reruns, then close I-0051

## Notes

Cost of delay inputs set by flai from I-0051. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T04:36:05Z, 0 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0051's one instance and the code. Nothing in tower's request path initializes lazily: the pools, schema, and consequent are set up before `app.listen` in `tower/src/server.ts`. The stall was a database call with no bound, on the shared Postgres while other namespaces deployed. Tower has no `/_ready`, and its probes are TCP checks (`integration/manifests/10-tower.yaml`), so the golden path's restart wait (`pods_ready` in `integration/scripts/lib.sh`) passed while tower's queries stalled. The fix gives tower a `/_ready` that runs a bounded query on the identity search table resolve reads, through consequent-postgres's own pool (`client(op)`), and points the probes at it, so that tower takes no traffic while that query stalls. A slow-request log line says, on the next instance, whether Postgres answered. Bounding each query below portcullis's 5 s is S-0049's T-0193 and is left to it.

`after`: S-0046, which adds `design/issues/I-0051-...md` on its branch. This story closes that issue, and the file is not on main until S-0046 is accepted.

Touches, and where each came from. The story declared none, so `flai touches suggest S-0053` was run from `tower/src/server.ts`, `tower/src/lib/build-app.ts`, and `integration/manifests/10-tower.yaml`.

| Touch | Source | Task |
|-------|--------|------|
| `tower/src/lib/readiness.ts` | layout: new module beside `restart-on-bundle-change.ts` | T-0229 |
| `tower/src/routes/health.ts` | layout: one file per route group | T-0229 |
| `tower/src/lib/build-app.ts` | design: registers every route | T-0229, T-0231 |
| `tower/src/server.ts` | design: builds both pools | T-0229 |
| `tower/spec/behavior/health.spec.ts` | layout: behavior tier | T-0229 |
| `integration/manifests/10-tower.yaml` | design: tower's TCP probes | T-0230 |
| `chart/templates/tower/deployment.yaml` | layout: the chart's tower deployment, which has no probes | T-0230 |
| `tower/src/lib/slow-request-log.ts`, `tower/spec/behavior/slow-request-log.spec.ts` | layout: new module and its spec | T-0231 |
| `tower/spec/integration/readiness.integration.spec.ts` | criterion 1: the reproducing test, testcontainers tier | T-0232 |
| `tower/TESTING.md` | co-change 39%: lists the specs | T-0232 |
| `design/issues/I-0051-...md`, `design/issues/summary.md` | criterion 2: `flai issue close` writes both | T-0233 |

The other co-change paths (the other services' manifests, `package.json`, actors, routes) changed with these files for other reasons and are left out. Portcullis's `identities.rs` is left out: a retry of a resolve that may create an account is not safe. `integration/scripts/lib.sh` needs no change, since `pods_ready` reads container readiness. No folder touch is kept.

Figures:

- Forecast: `flai forecast` gave 33m, from 129 s per unit of size over 9 done large-band remediation stories, times size 15. It is raised to 2h: the story reproduces a lock stall against a real Postgres in testcontainers and must pass three kluster golden-path runs, several minutes each. Delivery is moved by the same 1h27m.
- Cost of delay: `flai cod` gave 37.50 USD a week, from flai's input of 15m lost per 168h cycle at 150 USD an hour. It stands: one occurrence is all I-0051 records.

### Cause found while working

The planning's premise was wrong. consequent creates a type's search adapter on the first `find()` of that type in a process (`consequent/dist/search.js`, `getAdapter`). consequent-postgres's adapter runs DDL when it is created: `CREATE TABLE`/`INDEX IF NOT EXISTS identity_search` and `CREATE OR REPLACE FUNCTION set_identity_search_fields` (`consequent-postgres/dist/search.js`). So the first `POST /identities/resolve` after every restart ran that DDL on the request path. `tower/src/server.ts` now runs that `find` before `app.listen`. `/_ready` and the probes still gate readiness on a bounded read of `identity_search`.

### Verification

Namespace `s-0053`, deployed at abfe48f (deploy job `S-0053-deploy-20261128T054111Z`, passed). Three checks runs at that head:

| Run | Job | Step 2 login, step 6 callback | Tower restart wait |
|-----|-----|-------------------------------|--------------------|
| 1 | `S-0053-checks-20261128T060417Z` | PASS, account resolved | After herald's key rotation: Ready again in 22 s |
| 2 | `S-0053-checks-20261128T061820Z` | PASS, account resolved | After herald's key rotation: Ready again in 33 s |
| 3 | `S-0053-checks-20261128T062736Z` | PASS, account resolved | After herald's key rotation: Ready again in 62 s |

- The kubelet calls `/_ready` and `/_health` over HTTPS with no client certificate. The pod is Ready, and the live probe spec reads `httpGet /_ready`, scheme HTTPS.
- During the first deploy, about 58 s after tower began listening, `/_ready` logged `readiness check failed` with `consequent` not answering within 2000 ms, and the kubelet recorded a 503. That is a stall on `identity_search`, I-0051's kind. The TCP probe used to pass through such a stall; tower now leaves traffic until it clears.
- No `slow request` line was logged in any run, so no request waited past 2 s.
- Run 3's restart took 62 s to Ready again, against 22 to 33 s in runs 1 and 2. Tower logged no readiness failure in that window, so the time went before the port opened.
