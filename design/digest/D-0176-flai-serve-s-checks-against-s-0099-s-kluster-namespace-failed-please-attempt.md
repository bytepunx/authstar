---
id: D-0176
title: "flai serve's checks against S-0099's kluster namespace failed: please attempt the run again, I have updated the cluster after a new version of kluster attempts to default the pg size settings to…"
kind: answer
sources: [TH-0211, S-0099, TH-0212]
topics: [postgres, kluster, integration, testing, all]
paths: [integration/README.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md]
date: 2026-12-15
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0176 flai serve's checks against S-0099's kluster namespace failed: please attempt the run again, I have updated the cluster after a new version of kluster attempts to default the pg size settings to…

On 2026-12-15 the operator updated the shared dev cluster with a new kluster version, which sizes its Postgres `small` instead of `micro`. S-0099's fresh golden path passed on it with no Postgres stall, where four earlier runs had failed on I-0093.

S-0099's review checks failed on 2026-12-09 at golden-path step 4: keep's first request stalled in pg and answered 500 "Query read timeout", which is I-0093 (D-0170). A fresh deploy then failed on pg connect timeouts in tower and keep. The agent asked on TH-0212 whether to waive the live check, and the operator chose a fresh deploy later (D-0174). The operator, bytepunx, answered TH-0211 at 2026-12-15T23:14:34Z:

```text
please attempt the run again, I have updated the cluster after a new version of kluster attempts to default the pg size settings to small instead of micro.
```

S-0099's agent tore `s-0099` down and deployed fresh at 5024439, rebased onto main with S-0113's pool bound (D-0171). The golden path passed, and the close-out passed every tier. Its narrative records: "After the operator updated the cluster (TH-0211: Postgres sized small instead of micro), I tore s-0099 down and deployed fresh at 5024439, and the golden path passed."

This is the resize D-0172 left to the operator: the Postgres's size is set by kluster's addon, not by authstar. So an I-0093 stall on a cluster updated on or after 2026-12-15 is less expected than before. Record the instance on I-0093 as D-0170 says, and name the cluster's kluster version in it.

Source: TH-0211, TH-0212, S-0099 (`wip/archive/agents/S-0099.md` § Current state, § Decisions).
