---
id: D-0138
title: "T-0332: fix for I-0064, give consequent's event-stream cursors their own 25 s bound: 1"
kind: answer
sources: [TH-0147]
topics: [tower, node, code, all]
paths: [tower/src/lib/pg-pool.ts, tower/src/server.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/event-stream-timeout.integration.spec.ts, design/tech/tech-stack.md, tower/TESTING.md, design/issues/I-0064-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md, design/issues/summary.md]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0138 T-0332: fix for I-0064, give consequent's event-stream cursors their own 25 s bound: 1

The operator, bytepunx, answered TH-0147 at 2026-12-05T20:07:37Z.

What was asked:

```text
Recommended: give a cursor its own, longer timeout through the pool's `Client` option. Plain queries keep the 4 s.
```

The answer:

```text
1
```

Source: TH-0147.
