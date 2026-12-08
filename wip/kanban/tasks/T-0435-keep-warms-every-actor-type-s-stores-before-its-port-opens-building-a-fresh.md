---
id: T-0435
type: task
nature: remediation
title: Keep warms every actor type's stores before its port opens, building a fresh consequent and trying again when a store fails to initialize
status: done
parent: S-0101
owner: alex
created: 2026-12-08T00:08:43Z
updated: 2026-12-08T00:21:57Z
transitions:
  - to: ready
    at: 2026-12-08T00:08:46Z
    by: agent-S-0101
  - to: in-progress
    at: 2026-12-08T00:08:46Z
    by: agent-S-0101
  - to: done
    at: 2026-12-08T00:21:57Z
    by: agent-S-0101
stream: S-0101
tags: []
touches: [keep/src/lib/boot-consequent.ts, keep/spec/behavior/boot-consequent.spec.ts, keep/spec/integration/boot-warm-pg-loss.integration.spec.ts, keep/src/server.ts, keep/TESTING.md]
after: [T-0427]
usage:
  source: log
  seconds: 791
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 136
      output: 30970
      cache_read: 12047212
      cache_write: 122653
      cost: 3.8702
---
# T-0435 Keep warms every actor type's stores before its port opens, building a fresh consequent and trying again when a store fails to initialize

## Work

S-0101's kluster checks at 6c66f33 showed the pool alone does not fix golden-path step 4c. After keep's signet restart, its first plan-mapping request ran the `planMapping` search store's DDL, hit the 4 s query bound, and consequent cached the failed adapter: every later `POST /tenants/acme/plan-mappings` failed 500 with `Cannot read properties of null (reading 'actor')` (I-0079, second instance).

Port the two remedies tower and herald have:

- Tower warms its identity search store before the port opens (I-0051, `tower/src/server.ts`), so no request runs the DDL.
- Herald's `herald/src/lib/boot-consequent.ts` builds a fresh consequent on each attempt and tries again within a bound (I-0057), since a retry inside one consequent cannot get past the cached adapter.

Write `keep/src/lib/boot-consequent.ts`: `bootConsequent` builds consequent through `build` and warms each actor type's stores. Warm a searched type's search store with a `find` that matches nothing, and each type's actor and event stores with whatever consequent call first creates them. On a failure it builds a fresh consequent and tries again, within herald's bound (5 attempts, 1, 2, 4, 8 s), then throws the last error. Wire it into `keep/src/server.ts` before the port opens, with a pino child logger `component: 'boot'`. The one-shot jobs keep no retry: a failed job exits non-zero and its CronJob runs it again.

Cover it with `keep/spec/behavior/boot-consequent.spec.ts` (herald's cases, adapted), and with `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts`. That spec drops keep's Postgres connections while a store warms and shows boot recovers with a usable `planMapping` store. Check once that it fails without the retry. Avoid the sleep pattern S-0103 names in herald's spec. Add the boot retry to the I-0079 section of `keep/TESTING.md`.

It waits for T-0427, which wires the pool into `server.ts`.

## Done when

- Keep's `server.ts` warms every actor type's stores through `bootConsequent` before `app.listen`.
- Both specs pass under `flai test`, and the integration spec fails once without the retry, as recorded in Notes.
- `keep/TESTING.md` records the boot retry under I-0079.

## Notes

- Reproduction, 2026-12-08: with `attempts: 1` in the three recovery cases, `flai test keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` failed `keep-integration`, "Tests 3 failed | 15 passed (18)", each recovery case with `StoreUnavailableError` for `planMapping`. Restored, the spec passed on three runs.
- The warm-up writes one id-map row per type for `keep-boot-warm` on the first boot (consequent-postgres `mapIds`); later boots find it again. No event or snapshot is stored.
