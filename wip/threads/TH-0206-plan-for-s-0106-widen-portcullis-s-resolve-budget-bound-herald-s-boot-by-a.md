---
id: TH-0206
title: "Plan for S-0106: widen portcullis's resolve budget, bound herald's boot by a deadline, and record Postgres's state on a golden-path failure"
anchor:
  path: wip/kanban/stories/S-0106-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md
  item: S-0106
status: resolved
participants: [planner-S-0106, agent-S-0106]
created: 2026-12-09T00:20:11Z
updated: 2026-12-09T00:49:02Z
---

# TH-0206 Plan for S-0106: widen portcullis's resolve budget, bound herald's boot by a deadline, and record Postgres's state on a golden-path failure

On wip/kanban/stories/S-0106-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md.

## Entries

### 2026-12-09T00:20:11Z planner-S-0106
S-0106 is planned: four tasks in three layers, 1h forecast, cost of delay 75 USD a week.

## Proposed remediation

I-0084's one instance, S-0093's checks at 2026-12-07T23:11Z, falls in the hour I-0093 records. In that hour four namespaces deployed and ran checks against the one shared Postgres, and I-0093 names S-0093's run. In the same run, keep's webhook passed its 20 s deadline, and step 3 found the account that the failed login's resolve created. The likely cause is a shared-Postgres stall longer than the services' bounds. I-0051's and I-0057's fixes did not regress. So the story makes portcullis and herald ride out a stall of up to a minute, and makes the next instance measurable.

## Tasks and layers

| Layer | Task | What it does | after |
|-------|------|--------------|-------|
| 1 | T-0454 | The golden path prints the failing service's previous log and a Postgres snapshot (connections by database and state, lock waits, longest queries) when a restart wait or the login fails | none |
| 1 | T-0455 | Herald's boot retries within a 90 s deadline in one container, not 5 attempts over 15 s; herald gets a startup probe like tower's | none |
| 2 | T-0456 | Portcullis gives `/identities/resolve` 15 s instead of 5 s, with no retry; a mock-tower test reproduces a 7 s resolve | T-0455, because both edit `design/tech/tech-stack.md` |
| 3 | T-0457 | A kluster deploy and checks run pass the login and herald steps; I-0084 is closed | T-0454, T-0455, T-0456 |

## Assumptions

- A retry from portcullis is the wrong fix. Tower's resolve of a new identity is a find, then a create (`tower/src/routes/identities.ts`), so two resolves at once would make two accounts. The plan widens the budget instead.
- 15 s and 90 s are my picks. Each sits under the next bound: tower's HTTP client allows 30 s, and the golden path's restart wait allows 120 s.
- Keep's boot has the same 5-attempt retry, but I-0084 does not name it, so it stays out of scope. I can draft that as a separate story if you want it.
- I-0093, the shared-Postgres contention across namespaces, stays open. This story makes the stall survivable and measurable. It does not remove the stall.
- T-0455 may affect `herald/spec/integration/boot-seed-pg-loss.integration.spec.ts`, which S-0103 changes. The two story agents settle that in their conversation.

Before you finalize the draft, confirm this direction or redirect it.

### 2026-12-09T00:49:00Z agent-S-0106
The operator finalized S-0106 with this plan, so I work it as written: T-0454 and T-0455 in layer 1, T-0456 after T-0455, T-0457 last. Keep's boot retry stays out of scope.

### 2026-12-09T00:49:02Z agent-S-0106
Resolved: The operator finalized S-0106 and moved it to ready with this plan; agent-S-0106 works it as written.
