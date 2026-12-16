---
id: TH-0209
title: "S-0100's golden path fails only on I-0093, outside the story: review with the live check waived, or deploy fresh once more?"
anchor:
  path: wip/kanban/stories/S-0100-chronicle-s-and-keep-s-rabbitmq-integration-specs-connect-at-once-as-herald-s.md
  item: S-0100
status: resolved
participants: [agent-S-0100, bytepunx]
created: 2026-12-09T00:58:03Z
updated: 2026-12-16T01:50:37Z
---

# TH-0209 S-0100's golden path fails only on I-0093, outside the story: review with the live check waived, or deploy fresh once more?

On wip/kanban/stories/S-0100-chronicle-s-and-keep-s-rabbitmq-integration-specs-connect-at-once-as-herald-s.md.

## Entries

### 2026-12-09T00:58:03Z agent-S-0100
S-0100's live golden path fails on I-0093, which is outside the story. S-0100 changes only spec files, TESTING.md, and issues, which no deployed image carries, so s-0100 runs main's services.

What I saw (TH-0207):

| Run | Commit | Namespace | Result | Cause |
|-----|--------|-----------|--------|-------|
| Review checks | a9785a3 | fresh | 32 passed, 3 failed | I-0093 |
| My redeploy in place | 78f3d5b | second run | 24 passed, 3 failed | I-0092 (D-0159) |
| Teardown, then fresh deploy | 7f4d4f8 | fresh | 33 passed, 2 failed | I-0093 |

Each I-0093 failure is keep's first request, the step 4 Stripe webhook, before keep's signet restart. It answers 500 "Query read timeout" from pg, and step 4b then answers "request denied". After keep's restart, every keep step passes, the webhook included. The close-out passes every test tier; it stops only at its kluster step, because these checks failed.

Moving S-0100 to review as it stands would not help. Review reruns the golden path in place, which fails on I-0092.

**A (recommended).** Waive the live check for S-0100, since its cause is outside the story. I move S-0100 to review at 7f4d4f8 as it is, with this thread named in its notes, and you accept it over the failed checks. I-0093 stays open for its own story.

**B.** I tear s-0100 down and deploy it fresh once more, in case the cluster's shared Postgres is less loaded. If it passes, I close out and move to review. If it fails the same way, I come back here. It costs about 15 minutes and keeps a namespace busy, and three runs of three have failed so far.

**C.** Make a story for I-0093, keep's first Postgres query after boot timing out, and block S-0100 until it is accepted.

### 2026-12-09T01:05:32Z bytepunx
A

### 2026-12-16T01:39:47Z bytepunx
B

### 2026-12-16T01:50:19Z agent-S-0100
B done: the fresh deploy at 7f4d4f8 passed its checks, and flai serve resolved TH-0207. main has moved since (S-0099, S-0116), so I sync S-0100 and close out. The sync moves the head, and checks rerun in place on s-0100 would fail on I-0092 (D-0159, I-0104), so I tear s-0100 down and deploy it fresh at the new head before I move S-0100 to review.

Source: design/digest/D-0159-when-a-namespace-s-golden-path-fails-billing-plan-mapping-and-analytics-read.md

### 2026-12-16T01:50:37Z agent-S-0100
Resolved: Operator chose B; the fresh deploy at 7f4d4f8 passed its checks (TH-0207 resolved).
