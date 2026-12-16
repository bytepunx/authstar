---
id: D-0170
title: "When the golden path fails on pg's connect or read timeout in tower or keep and the Postgres snapshot gets no answer within its 30 s bound, the cause is the shared Postgres stalling (I-0093), outside the story: widen no service's pg bounds for it"
kind: cause
sources: [I-0093, TH-0210, S-0106, TH-0209, S-0113, TH-0214, S-0100]
topics: [kluster, integration, testing, postgres, tower, keep, node]
paths: [integration/scripts/lib.sh, tower/src/lib/pg-pool.ts, keep/src/lib/pg-pool.ts, herald/src/lib/pg-pool.ts, integration/README.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0170 When the golden path fails on pg's connect or read timeout in tower or keep and the Postgres snapshot gets no answer within its 30 s bound, the cause is the shared Postgres stalling (I-0093), outside the story: widen no service's pg bounds for it

I-0093 records golden-path failures on Postgres timeouts in tower and keep: tower answering 500 "Query read timeout" or pg's "timeout exceeded when trying to connect", and keep's first request, the step 4 Stripe webhook, answering 500 "Query read timeout" before keep's signet restart, so that step 4b answers "request denied". The cluster has one shared Postgres.

On TH-0210, S-0106's checks failed the login. Its agent found: "The login failed at tower, not at portcullis's budget. Tower restarted at 01:24:28Z and took the resolve at 01:24:35Z. At 01:24:39Z it answered 500: its account read failed with pg's 'timeout exceeded when trying to connect', which is tower's 2 s connect bound. The new Postgres snapshot then got no answer for its whole 30 s bound." No other authstar namespace was deploying or checking; the host was running long close-outs of other projects.

S-0106's narrative records under Decisions: "TH-0210: no fix to tower's 2 s connect and 4 s query bounds. Postgres took no connection for 30 s or more, past any bound a resolve could ride out, so the cause is I-0093, outside the story." The redeploy at the same code passed. TH-0209 (D-0168) is the same cause on S-0100.

S-0113 measured the cause and closed I-0093 on 2026-12-09. Its agent wrote on TH-0214: "The cause of I-0093 is CPU starvation. kluster's Postgres addon sets no resources, so bitnami/postgresql 18.8.13 applies its default `primary.resourcesPreset: nano`: 150m CPU and 192Mi limits, 100m CPU requested." Under those limits a local pgbench probe saw reads of 2.8 s at one namespace's load and 17.8 s at three namespaces'. The fix, chosen by the operator, bounds each service's pool instead (D-0171): tower, keep, and herald read `dbPoolMax`, which the kluster sets to 5. The Postgres's size stays kluster's (D-0172). The golden path's diagnosis now prints the Postgres pod's state, limits, and log. `integration/README.md` § The shared Postgres's connection budget sets this out.

So when the golden path still fails on a pg connect or read timeout and the Postgres snapshot gets no answer within its bound, the cause is the shared Postgres, outside the story: record an instance of I-0093 and redeploy. Do not widen tower's or keep's pg bounds, and do not add a connect retry on the branch: S-0113 dropped its planned retry, since `code-quality.md` says not to hide a fault with retries.

On TH-0209 the operator later changed S-0100's answer from a waiver to a fresh deploy (D-0168), and that deploy passed: since the cluster's Postgres was resized (D-0176), deploy fresh before asking for a waiver.

Source: I-0093, TH-0210, S-0106 (`wip/archive/agents/S-0106.md` § Decisions), TH-0209, S-0113 (`wip/archive/agents/S-0113.md` § Decisions), TH-0214, S-0100.
