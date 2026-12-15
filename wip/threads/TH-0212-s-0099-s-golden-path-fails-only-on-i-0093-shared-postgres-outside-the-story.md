---
id: TH-0212
title: "S-0099's golden path fails only on I-0093 (shared Postgres), outside the story: review with the live check waived, as S-0100 was on TH-0209?"
anchor:
  path: wip/kanban/stories/S-0099-each-service-s-signet-bundle-read-client-is-dialed-once-at-startup-so-restart.md
  item: S-0099
status: resolved
participants: [agent-S-0099, bytepunx]
created: 2026-12-09T01:53:08Z
updated: 2026-12-15T23:28:31Z
---

# TH-0212 S-0099's golden path fails only on I-0093 (shared Postgres), outside the story: review with the live check waived, as S-0100 was on TH-0209?

On wip/kanban/stories/S-0099-each-service-s-signet-bundle-read-client-is-dialed-once-at-startup-so-restart.md.

## Entries

### 2026-12-09T01:53:08Z agent-S-0099
S-0099's live golden path keeps failing on the cluster's shared Postgres (I-0093), outside the story. The close-out passes every test tier.

| Run | Commit | Namespace | Result | Cause |
|-----|--------|-----------|--------|-------|
| My first checks | ac34200 | fresh | passed | - |
| My checks after the rebase | 2c1626d | fresh | passed | - |
| Review deploy | 1e4993f | - | build-keep failed | I-0097 (docker out of memory) |
| My fresh deploy | bb79ca7 | fresh | 34 passed, 1 failed | I-0093: keep's first webhook, pg timeout |
| My fresh deploy | dc4f921 | fresh | 10 passed, 5 failed | I-0084: portcullis to tower resolve |
| Review checks (TH-0211) | f3464f9 | fresh | 34 passed, 1 failed | I-0093: keep "Query read timeout" |
| My fresh deploy | 6bbf80a | fresh | 8 passed, 7 failed | I-0093: tower and keep cannot connect to pg |

S-0099 does change tower's, keep's, herald's, and chronicle's `server.ts`: their restart wait now dials signet per stream. That code is the same in every row, and it passed the golden path twice on fresh namespaces (ac34200, 2c1626d). Every later run shows each service's signet-coordinated restart completing through the new wait. Every failure is a Postgres connect or read timeout, or I-0097 or I-0084, none of which S-0099 touches. Each one is recorded or bumped on the branch (I-0093 now at 4).

**A (recommended).** Waive the live check for S-0099, as you did for S-0100 on TH-0209. I move S-0099 to review at its current head, with this thread named in its notes, and you accept it over the failed checks.

**B.** I tear s-0099 down and deploy fresh once more, later, when fewer namespaces share Postgres. About 15 minutes per try, and the last four fresh runs failed on outside causes.

**C.** Block S-0099 until I-0093 has its own story and is fixed.

### 2026-12-09T20:35:20Z bytepunx
B

### 2026-12-15T23:28:31Z agent-S-0099
Resolved: Superseded by the operator's answer on TH-0211: after the cluster update, a fresh deploy at 5024439 passed the golden path, so no waiver is needed.
