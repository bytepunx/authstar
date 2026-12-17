---
id: T-0509
type: task
nature: remediation
title: Make keep's boot-warm-pg-loss spec wait until the pool has discarded the connection Postgres dropped before each next attempt
status: cancelled
parent: S-0124
owner: bytepunx
created: 2026-12-16T03:22:21Z
updated: 2026-12-17T13:07:44Z
transitions:
  - to: cancelled
    at: 2026-12-17T13:07:44Z
    by: agent-S-0124
stream: S-0124
tags: [keep, testing]
touches: [keep/spec/integration/boot-warm-pg-loss.integration.spec.ts]
---
# T-0509 Make keep's boot-warm-pg-loss spec wait until the pool has discarded the connection Postgres dropped before each next attempt

## Work

I-0095's three instances fail at three lines of `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts`. Each is one more failed attempt than the case expects: line 186 sees `[1, 2]` where `[1]` was expected, line 199 sees `[1, 2, 3]` where `[1, 2]` was expected, and line 165 sees `warmStores` reject with "Failed to initialize search adapter" rather than `StoreUnavailableError`. The spec already drops its trigger with `IF EXISTS`, so herald's fix (I-0080, S-0103) is in place and is not the cause.

The likely cause is the race I-0089 records. consequent-postgres 2.1.0 releases the client whose query `pg_terminate_backend` ended without passing it the error, so pg-pool keeps it idle until the dead socket's close event arrives. `letThrough` drops the trigger over `dbAdmin` and returns without waiting on the pool. Under host load (load average 44 to 91), the next attempt can check out that dead connection before the close event is handled, and fail on another type's store. The `SELECT 1` round trip in the give-up case and in the third-attempt case's first wait only gives the event loop a turn. It guarantees nothing. `keep/TESTING.md` says every wait makes that round trip, but `letThrough` does not.

- Confirm the cause first. Run the spec under load, or force the window, such as by checking out a pool client as soon as a drop has ended a connection, and see that an extra attempt takes a dead connection. Record what you saw in the narrative. If the cause turns out to be something else, say so on the plan's thread before you go on.
- Replace each wait between attempts, and case 1's "Postgres is back" step, with a wait that ends only once the pool has discarded every connection Postgres dropped. Make it deterministic, with no timing: for example, wait with `vi.waitFor` until `pool.totalCount` equals the test database's live backends in `pg_stat_activity`, leaving out `dbAdmin`'s own backend. The pool is idle while boot sleeps, so the two counts meet once the dead client is removed. Another check that is as deterministic will do.
- Keep the exact `attempts` assertions where the wait makes them hold. Otherwise assert what the case means, such as that boot recovered after the drop and before the bound, and say why in the case's comment.
- Add a case that reproduces the race, failing without the wait and passing with it, where one can be made deterministic. If none can, say why in the spec's header comment and in the story's Notes, as criterion 1 allows.
- Leave `keep/src/lib/boot-consequent.ts` and `keep/src/lib/pg-pool.ts` alone. The release fix belongs to consequent-postgres (S-0111, D-0108, D-0109), and no runtime shim is added meanwhile.

This task waits for nothing, and the other two tasks wait for it.

## Done when

- The spec's waits between attempts, and case 1's step after Postgres comes back, end only once the pool holds no connection Postgres dropped, with no fixed delay.
- `flai test keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` passes.
- The narrative records the cause as confirmed, or names the cause found instead.

## Notes
- 2026-12-17T13:07:44Z: moved to cancelled: S-0111 (accepted 2026-12-17) fixed the cause at its root: consequent-postgres 2.1.1 releases the client a dropped connection failed with its error, so pg-pool destroys it before the next checkout, and S-0111 added the case that reproduces I-0089 (fails every run on 2.1.0). A wait on pool.totalCount would wait for nothing: the pool already holds no dropped client when the next attempt starts. Recorded in S-0124's Decisions.
