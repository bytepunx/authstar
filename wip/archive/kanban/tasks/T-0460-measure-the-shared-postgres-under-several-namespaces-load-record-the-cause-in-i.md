---
id: T-0460
type: task
nature: research
title: Measure the shared Postgres under several namespaces' load, record the cause in I-0093, and propose the fix on a thread on S-0113
status: done
parent: S-0113
owner: bytepunx
created: 2026-12-09T05:33:04Z
updated: 2026-12-09T15:36:37Z
transitions:
  - to: ready
    at: 2026-12-09T09:34:52Z
    by: agent-S-0113
  - to: in-progress
    at: 2026-12-09T09:34:53Z
    by: agent-S-0113
  - to: done
    at: 2026-12-09T15:36:37Z
    by: agent-S-0113
stream: S-0113
tags: [integration, tower, keep, herald]
touches: [design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/summary.md]
after: [T-0459]
usage:
  source: log
  seconds: 745
  estimated: true
  priced_by: harness
  models:
    - model: claude-haiku-5-5
      input: 8
      output: 9475
      cache_read: 90990
      cache_write: 57680
      cost: 0.0129
    - model: claude-opus-5-5
      input: 80
      output: 20070
      cache_read: 7816032
      cache_write: 182535
      cost: 3.3828
---
# T-0460 Measure the shared Postgres under several namespaces' load, record the cause in I-0093, and propose the fix on a thread on S-0113

## Work

The story asks for a fix proposed from I-0093's instances before one is built. Find the cause, then ask.

- Read kluster's Postgres addon, `~/git/kluster/kluster-lib/addon/postgres.go`, without changing it: its image, `max_connections`, resources, storage, and durability settings (`fsync`, `synchronous_commit`).
- Measure what several namespaces cost it. Open, from inside the cluster, the connections four namespaces' pools may hold (pg's default `max` of 10 per pool in tower, keep, and herald, about 30 a namespace), run reads through them, and record connect and query latency and any refusal. Where the host allows, deploy and check S-0113's namespace while another namespace runs its checks, with T-0459's diagnosis on.
- Bump I-0093 with `flai issue bump` and what was measured.
- Open a thread on S-0113 naming the cause and the fix, your recommendation first, with the alternatives. They include: bounding each service's pool so the namespaces fit under `max_connections`; letting a connect ride out a short stall within its caller's budget (portcullis's 15 s resolve, keep's 20 s webhook); and a change to kluster's addon, outside this repository, which is the operator's to make or to put in a story there.
- Once answered, rewrite the fix tasks T-0461, T-0462, and T-0463, and T-0464 where it must change, to the chosen fix with `flai edit`, or cancel them, and say why in the narrative's `## Decisions`.

It waits for T-0459, whose diagnosis it reads in the deploy it runs.

## Done when

- I-0093 records the measured cause.
- The thread on S-0113 is answered, and the fix tasks match the answer.

## Notes
