---
id: D-0099
title: "When golden-path step 5 fails because herald is not Ready within 120 s of its signet-coordinated restart, and its previous container crashed in seedBuiltInTemplates reading 'actor' of null, the cause is herald's boot crash (I-0057), outside the story: record an instance and redeploy at the same head"
kind: cause
sources: [S-0060, TH-0120, I-0057, S-0081, I-0084, S-0106]
topics: [kluster, integration, herald, testing, postgres, boot, restart]
paths: [integration/scripts/scenario-golden-path.sh, herald, herald/src/lib/boot-consequent.ts, herald/src/lib/seed-templates.ts, herald/src/lib/pg-pool.ts, design/tech/tech-stack.md, design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: [S-0106]
---

# D-0099 When golden-path step 5 fails because herald is not Ready within 120 s of its signet-coordinated restart, and its previous container crashed in seedBuiltInTemplates reading 'actor' of null, the cause is herald's boot crash (I-0057), outside the story: record an instance and redeploy at the same head

flai serve's checks of S-0060 at 694807ad failed at golden-path step 5 (TH-0120). Steps 1 to 4c, the first-admin login and its grants among them, passed.

agent-S-0060 found the cause on TH-0120: "Step 5 failed because herald was not Ready within 120s of its signet-coordinated restart. Herald's previous container crashed at boot in `seedBuiltInTemplates` with `TypeError: Cannot read properties of null (reading 'actor')`, thrown by consequent's dispatch. Tower crashed at the same moment with pg-pool `Connection terminated unexpectedly`, so the shared Postgres likely dropped connections, as in I-0046. Herald came up on its own after 4 restarts, too late for the wait."

S-0060 changed only tower's `redeemInvite`. Its narrative records under Decisions: "TH-0120's failure is outside S-0060: herald's boot crash (I-0057) and the shared Postgres dropping connections. I made no change to the branch for it, only recorded I-0057 and redeployed." The redeploy's checks passed at 62f2f4ee.

S-0081 (accepted 2026-12-06) fixed I-0057 and closed it. I-0057's fix: "Herald's pg pool is now createPgPool (herald/src/lib/pg-pool.ts), with error listeners and timeouts as tower's, handed to consequent-postgres 2.1.0. consequent caches a store adapter that failed to initialize and resolves no instance, so seedBuiltInTemplates now throws TemplateStoreUnavailableError instead of dispatching into a null instance, and bootConsequent (herald/src/lib/boot-consequent.ts) builds a fresh consequent and seeds again, 5 attempts over 15 s." Its narrative adds: "consequent 2.0.8's getAdapter and onStoreAdapterFailure match 2.0.1's, so a consequent upgrade does not fix I-0057 and the boot rebuild-and-retry stays." `design/tech/tech-stack.md` records the pool and the retry. The golden path passed at fed542b8 with herald Ready 16 s after its step-5 restart.

So on a branch based on main after S-0081, herald logs `TemplateStoreUnavailableError` and boots on a later attempt instead of crashing on `actor` of null. That TypeError at `seedBuiltInTemplates` now means the branch predates S-0081, or a change dispatches into a consequent whose store failed to initialize. Herald exiting after all 5 attempts means Postgres stayed unreachable for 15 s: that is the shared Postgres (D-0073), not the branch. On a branch that predates the fix, record an instance on I-0057 and redeploy at the same head. This is not I-0027's OAEP decoding error at step 5 (D-0050), nor the restart-lock hang (D-0062).

S-0106 (accepted 2026-12-09) widened that retry for I-0084: herald's boot now retries until a 90 s deadline in one container instead of 5 attempts over 15 s, and the chart gives herald a 2-minute startup probe (D-0169). So on a branch based on main after S-0106, herald exiting at boot means Postgres stayed unreachable for 90 s, the shared Postgres's stall (D-0170).

Source: S-0060, TH-0120, I-0057, S-0081 (`wip/archive/agents/S-0081.md` § Decisions), I-0084, S-0106.
