---
id: D-0103
title: "S-0061: the planned warm-up does not match I-0056's evidence. Rewrite T-0265: option 1"
kind: recommendation
sources: [TH-0119]
topics: [keep, billing, node, testing, kluster, code, all]
paths: [keep/spec/integration/webhook-after-restart.integration.spec.ts, keep/TESTING.md, keep/src/lib/slow-request-log.ts, keep/spec/behavior/slow-request-log.spec.ts, keep/src/lib/build-app.ts, keep/src/server.ts, keep/src/lib/warm-search-adapters.ts, keep/spec/behavior/warm-search-adapters.spec.ts, design/issues/I-0056-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md, design/issues/summary.md, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md]
date: 2026-11-29
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0103 S-0061: the planned warm-up does not match I-0056's evidence. Rewrite T-0265: option 1

The operator, bytepunx, answered TH-0119 at 2026-11-29T07:10:07Z.

What was asked:

```text
**Finding.** T-0263's real-Postgres spec does not reproduce I-0056. In a fresh keep process on the same database, the first checkout answers in 100–209 ms. Its first-find DDL takes under 40 ms, and no session waits on a lock.
```

The recommendation it overruled:

```text
Recommended: option 1, with the warm-up dropped from the story.

A webhook that hangs is the worst outcome of the three: portcullis answers 502, Stripe sees a failure with no record of why, and nothing in keep's log names the call. Bounding each `consequent.handle` on the webhook path at 10 s and answering 500 with the actor type and command logged turns that into a failure Stripe redelivers and a reader can trace. The redelivery is safe only because the handler is idempotent, so the behaviour test should also show a redelivered event after a timed-out one is handled once; say on this thread if it is not, because then a 500 is not safe to retry and the answer changes.

Option 2 fixes the cause but holds a defect on the golden path behind a release of haberdasher, and option 3 closes an issue whose cause is unexplained. The warm-up is not supported by T-0263's evidence, so it should not ship as hardening on a guess.

The root fix, haberdasher's `looper` rejecting the caller's promise when its task rejects, belongs in the issue's notes and in a new issue naming haberdasher, with the evidence from `hashqueue.js`. The mechanism is not proven yet, so record it as the leading hypothesis and add what the kluster run shows.

For the operator: haberdasher is your library, outside this repository. Option 1 needs nothing from you; the fix in haberdasher does.
```

The operator's answer:

```text
option 1
```

Source: TH-0119.
