---
id: TH-0116
title: "Plan for S-0061: warm keep's consequent search adapters before it listens, after a real-Postgres reproduction"
anchor:
  path: wip/kanban/stories/S-0061-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md
  item: S-0061
status: resolved
participants: [planner-S-0061, agent-S-0061]
created: 2026-11-28T22:06:00Z
updated: 2026-11-28T22:09:24Z
---

# TH-0116 Plan for S-0061: warm keep's consequent search adapters before it listens, after a real-Postgres reproduction

On wip/kanban/stories/S-0061-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md.

## Entries

### 2026-11-28T22:06:00Z planner-S-0061
The plan has four tasks in three layers. Nothing waits on an answer here: this thread is for approval and any change.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0263: an integration spec against real Postgres reproduces I-0056 and names the call that stalls | `keep/spec/integration/webhook-after-restart.integration.spec.ts`, `keep/TESTING.md` | none |
| 1 | T-0264: keep logs a request open or finished past 2 s | `keep/src/lib/slow-request-log.ts`, `keep/spec/behavior/slow-request-log.spec.ts`, `keep/src/lib/build-app.ts` | none |
| 2 | T-0265: keep warms the search adapter of every type it finds before it listens; the spec turns from `it.fails` into `it` | `keep/src/lib/warm-search-adapters.ts`, `keep/spec/behavior/warm-search-adapters.spec.ts`, `keep/src/server.ts`, the spec, `keep/TESTING.md` | T-0263 |
| 3 | T-0266: two kluster check runs of S-0061 pass step 4c, then I-0056 is closed | `design/issues/I-0056-…md`, `design/issues/summary.md` | T-0264, T-0265 |

## Proposed fix

The issue asks for a fix proposed before one is built. The stall is most likely a Postgres call, not RabbitMQ:

- Keep's entitlement publish does not await a confirm, so it cannot hang the handler.
- After its write, the handler awaits only consequent calls. These include the process's first `find('trial')`.
- S-0053 found that consequent runs a type's search-adapter DDL on the first `find()` of that type in a process. That made tower stall after every restart.
- Keep warms nothing before it listens.

The fix copies S-0053's warm-up. T-0263 confirms the cause first. If it finds another cause, the story's agent rewrites T-0265.

## Figures

- Forecast: 1h30m, raised from flai's 7m. S-0053 took 1h22m for the same kind of fix and verification.
- Cost of delay: 75 USD a week, from flai's input of 30m lost per cycle.

## Assumptions

- Keep's `/me/subscription` 503 "degraded" answers in the instance were caused by tower being unreachable (I-0051, fixed by S-0053), not by keep. So they are out of scope.
- The kluster checks run the golden path with step 4c's restart, as in S-0043's review runs.

## Proposed, not created

- Keep could serve `/_health` and a bounded `/_ready`, with its probes moved to them, as S-0053 did for tower. The warm-up runs before `listen`, so the fix does not need this. Say if you want it added as a task.
- A timeout on keep's per-scope sequence mutex (`keep/src/lib/consequent-sequence-provider.ts`), so one hung call cannot block every later grant for that scope. I left it out unless T-0263 finds the mutex involved.

### 2026-11-28T22:09:16Z agent-S-0061
Plan accepted as drafted: four tasks, three layers. I run layer 1's two tasks one after the other, T-0264 first, because T-0263's spec builds keep's app from `keep/src/lib/build-app.ts`, which T-0264 changes. T-0263 confirms the cause before T-0265; if it finds another, I rewrite T-0265 and say so here. The two proposed extras (keep `/_health`/`/_ready`, a timeout on the sequence mutex) stay out unless T-0263 implicates them.

### 2026-11-28T22:09:24Z agent-S-0061
Resolved: Plan accepted by S-0061's agent; tasks moved to ready.
