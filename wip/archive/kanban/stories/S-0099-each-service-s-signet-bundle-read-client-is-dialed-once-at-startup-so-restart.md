---
id: S-0099
type: story
nature: improvement
title: Each service's signet bundle-read client is dialed once at startup, so restart coordination may fail once its workload SVID expires
status: done
owner: alex
created: 2026-12-07T01:31:37Z
updated: 2026-12-15T23:58:24Z
transitions:
  - to: ready
    at: 2026-12-07T22:15:45Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-08T23:51:55Z
    by: agent-S-0099
  - to: review
    at: 2026-12-09T00:48:19Z
    by: agent-S-0099
  - to: in-progress
    at: 2026-12-09T00:50:01Z
    by: flai
  - to: review
    at: 2026-12-09T01:37:20Z
    by: agent-S-0099
  - to: in-progress
    at: 2026-12-09T01:44:13Z
    by: flai
  - to: review
    at: 2026-12-15T23:28:35Z
    by: agent-S-0099
  - to: done
    at: 2026-12-15T23:58:24Z
    by: bytepunx
blocked:
  - from: 2026-12-09T01:53:33Z
    until: 2026-12-09T15:36:01Z
    reason: awaiting the operator on TH-0211
  - from: 2026-12-09T15:36:30Z
    until: 2026-12-09T20:34:58Z
    reason: awaiting the operator on TH-0211
tags: [tower, keep, herald, chronicle, signet]
touches: [tower/src/server.ts, tower/src/lib/signet-restart-client.ts, tower/spec/behavior/signet-restart-client.spec.ts, tower/TESTING.md, keep/src/server.ts, keep/src/lib/signet-restart-client.ts, keep/spec/behavior/signet-restart-client.spec.ts, keep/TESTING.md, herald/src/server.ts, herald/src/lib/signet-restart-client.ts, herald/spec/behavior/signet-restart-client.spec.ts, herald/TESTING.md, chronicle/src/server.ts, chronicle/src/lib/signet-restart-client.ts, chronicle/spec/behavior/signet-restart-client.spec.ts, chronicle/TESTING.md, design/system/overview.md, design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md, design/issues/summary.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 7651
  priced_by: harness
  turns:
    - day: 2026-12-08
      work: 23
    - day: 2026-12-09
      ceremony: 10
      work: 140
    - day: 2026-12-15
      ceremony: 1
      work: 14
  subagents:
    - type: fork
      runs: 4
      calls: 35
      cost: 2.2958
      last: 2026-12-08T23:57:56Z
  models:
    - model: claude-opus-5-5
      input: 490
      output: 91002
      cache_read: 50379876
      cache_write: 1053923
      cost: 20.0946
  strategic:
    - kind: planner
      seconds: 2
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 3
          output: 274
          cache_read: 192877
          cache_write: 1454
          cost: 0.0557
    - kind: orchestrator
      seconds: 245
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 145
          output: 1072
          cache_read: 4476868
          cache_write: 736006
          cost: 5.5816
cost_of_delay:
  inputs:
    time_lost_per_cycle: 35m
    by: alex
    at: 2026-12-07T04:39:54Z
  value: 87.5
  by: agent
  at: 2026-12-07T04:40:00Z
forecast:
  duration: 50m
  delivery: 2026-12-09T07:48:00Z
  basis: "Its own forecast of 50m; 2nd in the pull order with an in-progress limit of 2, behind S-0094 and S-0098."
  by: flai
  at: 2026-12-08T23:38:05Z
finalized:
  by: alex
  at: 2026-12-07T04:40:17Z
---
# S-0099 Each service's signet bundle-read client is dialed once at startup, so restart coordination may fail once its workload SVID expires

## Goal

S-0091 makes the signet write clients dial per write, because a client holding the SVID it fetched at startup fails with "bad certificate" once that SVID expires (I-0077). The bundle-read client in each service's `server.ts` is dialed once at startup too, and `waitForRestart` polls on it every 10 s. Find out whether that channel fails after its SVID expires, and if it does, make it present a current SVID (TH-0153).

## Acceptance criteria
- [x] a spec shows whether a service's bundle-read channel keeps working after the SVID it was dialed with expires
- [x] where it does not, the bundle-read client presents a current SVID, and the spec passes

## Tasks
- T-0417 Tower's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
- T-0418 Keep's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
- T-0419 Herald's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
- T-0420 Chronicle's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
- T-0421 The overview's Service identity row says how each service's signet bundle-read channel gets a current SVID

## Notes

Raised by the operator on TH-0153 from S-0091's planner's proposed addition.

### Planning

What the code shows, before any spec runs:

- `@bytepunx/signet-client` 0.9.0, in every Node service, fetches one SVID per `dialWorkload` and builds static gRPC SSL credentials from it. Its own comment says there is no background rotation (`dist/workload.js`). `waitForRestart` reopens its `watchServiceBundle` stream on the same client after any error, with backoff up to 30 s, and swallows the error (`dist/restart.js`, `runWatchLoop`). So once the SVID expires, a reconnect presents an expired certificate, and the wait never sees a bundle change. This is inferred from the code; the specs confirm it.
- Tower, keep, herald, and chronicle hold the startup client for `waitForRestart` in `server.ts`. They are in scope.
- Portcullis is out of scope for the fix. The Rust `signet-client` 0.6.0's `dial_workload` backs its channel with a `spiffe::X509Source` that rotates the SVID in the background.
- Web, steward, and lookout close their dial after the startup fetch. The short-lived scripts (`keep/src/sync-pricing.ts`, `keep/src/report-tenant-scope.ts`, `herald/src/purge-retention.ts`) dial per run and do not poll. Neither group is affected.

Proposed fix: a per-service `src/lib/signet-restart-client.ts` gives `waitForRestart` a client whose watch and lock streams each dial afresh, so that each stream presents a current SVID. The per-service copy follows the existing `restart-on-bundle-change.ts` and `restart-supervisor.ts` pattern. A fix inside `@bytepunx/signet-client` would be the cleaner place, but it is outside this repository.

Tasks: T-0417 (tower), T-0418 (keep), T-0419 (herald), and T-0420 (chronicle) form layer 1. They share no file. T-0421 (the overview) is layer 2, after all four, because it documents their change.

Touches, all files, no folder:

| Touch | Source | Why |
|-------|--------|-----|
| `{tower,keep,herald,chronicle}/src/server.ts` | design (goal, TH-0153) | Where each dials once and calls `waitForRestart` |
| `{tower,keep,herald,chronicle}/src/lib/signet-restart-client.ts` | layout | The new per-service module, beside `restart-on-bundle-change.ts` |
| `{tower,keep,herald,chronicle}/spec/behavior/signet-restart-client.spec.ts` | criterion 1 | The spec that shows whether the channel survives expiry; no current spec fakes this dial |
| `{tower,keep,herald,chronicle}/TESTING.md` | layout | Each service records its signet and SVID findings there |
| `design/system/overview.md` | design | Its Cross-cutting "Service identity" row |

`flai touches suggest S-0099` listed nothing before touches were written, since the story declared none. With them, its co-change list tops out at each service's `src/lib/build-app.ts` (8–10%) and `package.json` (7%). Both were left out, because the fix adds no route and no dependency. `tower/src/lib/signet-admin.ts` (4%) is S-0091's. No `after`: S-0099 reads no output of S-0091 or of any other story. Both stories touch `{keep,tower,herald}/TESTING.md` and `design/system/overview.md`, which a trial merge judges.

Figures:

- Forecast: 50m, delivery 2026-12-07T14:59:00Z. `flai forecast` gave 36m (111 s per unit of size over 12 done improvement stories on claude-opus-5-5, size 19). Raised by 14m because the close-out runs the behavior tiers of four services, and each task writes a failing spec before its fix. The delivery is flai's, 13th in the pull order, moved by the 14m added.
- Cost of delay: no value yet. S-0099 has no inputs and no epic, so `flai cod` cannot work one out. The inputs are asked for on TH-0173.
- 2026-12-09T00:50:01Z: moved to in-progress: flai serve's kluster deploy of S-0099 failed at the build-keep step, at commit 1e4993f5c95d
- 2026-12-09T01:44:13Z: moved to in-progress: flai serve's checks of S-0099 against its kluster namespace ended failed, at the check golden-path, at commit f3464f9cf32a
