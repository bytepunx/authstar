---
id: D-0168
title: "S-0100's golden path fails only on I-0093, outside the story: review with the live check waived, or deploy fresh once more: A"
kind: answer
sources: [TH-0209]
topics: [testing, integration, chronicle, keep, node, code, all]
paths: [chronicle/spec/lib/rabbitmq-broker.ts, chronicle/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/integration/rabbitmq.integration.spec.ts, chronicle/TESTING.md, keep/spec/lib/rabbitmq-broker.ts, keep/spec/behavior/rabbitmq-broker.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, keep/TESTING.md, design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md, design/issues/summary.md, design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0168 S-0100's golden path fails only on I-0093, outside the story: review with the live check waived, or deploy fresh once more: A

The operator, bytepunx, answered TH-0209 at 2026-12-09T01:05:32Z.

What was asked:

```text
S-0100's live golden path fails on I-0093, which is outside the story. S-0100 changes only spec files, TESTING.md, and issues, which no deployed image carries, so s-0100 runs main's services.
```

The answer:

```text
A
```

Source: TH-0209.
