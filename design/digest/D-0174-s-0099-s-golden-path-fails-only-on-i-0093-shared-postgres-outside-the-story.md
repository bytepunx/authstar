---
id: D-0174
title: "S-0099's golden path fails only on I-0093 (shared Postgres), outside the story: review with the live check waived, as S-0100 was on TH-0209: B"
kind: answer
sources: [TH-0212, S-0099, TH-0211, TH-0209]
topics: [kluster, integration, testing, workflow, postgres, tower, keep, herald, chronicle, all]
paths: [tower/src/server.ts, keep/src/server.ts, herald/src/server.ts, chronicle/src/server.ts, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0174 S-0099's golden path fails only on I-0093 (shared Postgres), outside the story: review with the live check waived, as S-0100 was on TH-0209: B

A story that changes a deployed service's code does not get its live golden-path check waived for a shared-Postgres failure (I-0093), as a story that changes no service did. The operator chose to tear the namespace down and deploy fresh again later instead.

S-0099 changes tower's, keep's, herald's, and chronicle's `server.ts`: their restart wait now dials signet afresh per stream. Its golden path passed twice on fresh namespaces (ac34200, 2c1626d), then failed on four later runs for causes outside the story: I-0097 (docker out of memory), I-0093 twice, and I-0084. Its agent asked on TH-0212 to have the check waived "as you did for S-0100 on TH-0209" (D-0168):

- "**A (recommended).** Waive the live check for S-0099 ... and you accept it over the failed checks."
- "**B.** I tear s-0099 down and deploy fresh once more, later, when fewer namespaces share Postgres."
- "**C.** Block S-0099 until I-0093 has its own story and is fixed."

The operator, bytepunx, answered at 2026-12-09T20:35:20Z:

```text
B
```

The outcome: on 2026-12-15 the operator updated the cluster's Postgres sizing (TH-0211, D-0176). S-0099 was torn down and deployed fresh at 5024439, and the golden path passed. Its agent resolved TH-0212: "after the cluster update, a fresh deploy at 5024439 passed the golden path, so no waiver is needed."

So a story that changes a service gets its live proof from a fresh deploy, as D-0160 also says for a fix whose criterion is the live check. On 2026-12-16 the operator changed TH-0209's answer to B as well (D-0168), so S-0100, which changed no service, also got a fresh deploy rather than the waiver, and it passed. D-0161's waiver stands only for its own case, when no namespace could be had.

Source: TH-0212, TH-0211, S-0099 (`wip/archive/agents/S-0099.md` § Decisions), TH-0209.
