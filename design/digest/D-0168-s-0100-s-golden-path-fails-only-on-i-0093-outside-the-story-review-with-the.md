---
id: D-0168
title: "S-0100's golden path fails only on I-0093, outside the story: review with the live check waived, or deploy fresh once more: A"
kind: answer
sources: [TH-0209, S-0100, TH-0211, S-0099]
topics: [testing, integration, chronicle, keep, node, code, all]
paths: [chronicle/spec/lib/rabbitmq-broker.ts, chronicle/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/integration/rabbitmq.integration.spec.ts, chronicle/TESTING.md, keep/spec/lib/rabbitmq-broker.ts, keep/spec/behavior/rabbitmq-broker.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, keep/TESTING.md, design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md, design/issues/summary.md, design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0168 S-0100's golden path fails only on I-0093, outside the story: review with the live check waived, or deploy fresh once more: A

When a story that changes nothing a deployed image carries fails its live golden path only on the shared Postgres stall (I-0093), the operator chose to waive the live check and accept it as it stands, rather than deploy fresh again or block it on a story for I-0093.

S-0100 changes only spec files, `TESTING.md`, and issues, so its namespace runs main's services. Its agent asked on TH-0209 after three runs failed:

| Run | Commit | Namespace | Result | Cause |
|-----|--------|-----------|--------|-------|
| Review checks | a9785a3 | fresh | 32 passed, 3 failed | I-0093 |
| Redeploy in place | 78f3d5b | second run | 24 passed, 3 failed | I-0092 (D-0159) |
| Teardown, then fresh deploy | 7f4d4f8 | fresh | 33 passed, 2 failed | I-0093 |

"Each I-0093 failure is keep's first request, the step 4 Stripe webhook, before keep's signet restart. It answers 500 'Query read timeout' from pg, and step 4b then answers 'request denied'. After keep's restart, every keep step passes." The close-out passed every test tier and stopped only at its kluster step.

- "**A (recommended).** Waive the live check for S-0100, since its cause is outside the story. I move S-0100 to review at 7f4d4f8 as it is, with this thread named in its notes, and you accept it over the failed checks. I-0093 stays open for its own story."
- "**B.** I tear s-0100 down and deploy it fresh once more."
- "**C.** Make a story for I-0093 and block S-0100 until it is accepted."

The operator, bytepunx, answered at 2026-12-09T01:05:32Z:

```text
A
```

This followed D-0161, the same choice for S-0092, which also changed no service.

The operator changed the answer a week later. bytepunx answered TH-0209 again at 2026-12-16T01:39:47Z:

```text
B
```

That is: tear `s-0100` down and deploy it fresh once more. By then the cluster's Postgres had been resized (TH-0211, D-0176), and S-0099's fresh deploy had passed on the same cause (D-0174). S-0100's narrative's Decisions: "Operator answered B on TH-0209 (after first answering A); carried out: the fresh deploy at 7f4d4f8 passed the golden path." After a sync onto main it tore `s-0100` down again and deployed fresh at 49ae362, where the deploy, the checks, and the close-out passed, and the operator accepted S-0100 on 2026-12-16 with no waiver.

So the operator's last word on TH-0209 is B, not A: a story that changes no service, whose golden path fails only on the shared Postgres, gets a fresh deploy first, as a story that changes a service does (D-0174). D-0161's waiver came when no namespace could be had. Contrast D-0160: a fix whose criterion is the live check gets the live proof first. D-0170 says how to tell I-0093 from a branch fault.

Source: TH-0209, S-0100 (`wip/archive/agents/S-0100.md` § Decisions), TH-0211, S-0099.
