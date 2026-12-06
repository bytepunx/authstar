---
id: I-0057
title: "Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out"
class: defect
status: closed
count: 1
cost: 20m
first_reported: 2026-11-28T22:51:10Z
last_reported: 2026-11-28T22:51:10Z
updated: 2026-12-06T07:55:01Z
---

# I-0057 Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out

## Description
Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out

## Instances

### 2026-11-28T22:51:10Z
Story: S-0060.
S-0060's checks at 694807ad (s-0060, 2026-11-28T22:45Z) failed at golden-path step 5: after the herald key-rotation push, herald began its signet-coordinated restart but was not Ready within 120s. kubectl logs --previous showed 'TypeError: Cannot read properties of null (reading 'actor') at onInstance (consequent/dist/dispatch.js:92) ... at seedBuiltInTemplates (dist/lib/seed-templates.js:28) at main (dist/server.js:181)'. Tower restarted at the same moment with 'Connection terminated unexpectedly' from pg-pool in ensureContactsSchema, so the shared Postgres likely dropped connections (as in I-0046). Herald came up on its own after 4 restarts, past the wait. S-0060 changes only tower's redeemInvite; the same code passed the golden path at 29c0d4ff.

## Remediation

Story S-0081 remediates this issue, created from it at 2026-12-05T20:09:32Z.
Closed 2026-12-06T07:55:01Z: Fixed by S-0081. Herald's pg pool is now createPgPool (herald/src/lib/pg-pool.ts), with error listeners and timeouts as tower's, handed to consequent-postgres 2.1.0. consequent caches a store adapter that failed to initialize and resolves no instance, so seedBuiltInTemplates now throws TemplateStoreUnavailableError instead of dispatching into a null instance, and bootConsequent (herald/src/lib/boot-consequent.ts) builds a fresh consequent and seeds again, 5 attempts over 15 s. herald/spec/behavior/seed-templates.spec.ts and herald/spec/integration/boot-seed-pg-loss.integration.spec.ts reproduce the cause, the latter against a real Postgres that drops the connection while the template store is created. The golden path passed at fed542b8 with herald Ready 16 s after its step-5 restart.
