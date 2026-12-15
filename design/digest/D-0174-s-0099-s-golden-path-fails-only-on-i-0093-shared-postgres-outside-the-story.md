---
id: D-0174
title: "S-0099's golden path fails only on I-0093 (shared Postgres), outside the story: review with the live check waived, as S-0100 was on TH-0209: B"
kind: answer
sources: [TH-0212]
topics: [chronicle, node, herald, keep, tower, code, all]
paths: [tower/src/server.ts, tower/src/lib/signet-restart-client.ts, tower/spec/behavior/signet-restart-client.spec.ts, tower/TESTING.md, keep/src/server.ts, keep/src/lib/signet-restart-client.ts, keep/spec/behavior/signet-restart-client.spec.ts, keep/TESTING.md, herald/src/server.ts, herald/src/lib/signet-restart-client.ts, herald/spec/behavior/signet-restart-client.spec.ts, herald/TESTING.md, chronicle/src/server.ts, chronicle/src/lib/signet-restart-client.ts, chronicle/spec/behavior/signet-restart-client.spec.ts, chronicle/TESTING.md, design/system/overview.md, design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md, design/issues/summary.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0174 S-0099's golden path fails only on I-0093 (shared Postgres), outside the story: review with the live check waived, as S-0100 was on TH-0209: B

The operator, bytepunx, answered TH-0212 at 2026-12-09T20:35:20Z.

What was asked:

```text
S-0099's live golden path keeps failing on the cluster's shared Postgres (I-0093), outside the story. The close-out passes every test tier.
```

The answer:

```text
B
```

Source: TH-0212.
