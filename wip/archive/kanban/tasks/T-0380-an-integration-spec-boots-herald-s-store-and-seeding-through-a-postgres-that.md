---
id: T-0380
type: task
nature: remediation
title: An integration spec boots herald's store and seeding through a Postgres that drops it, and herald comes up
status: done
parent: S-0081
owner: bytepunx
created: 2026-12-05T20:14:25Z
updated: 2026-12-06T07:37:14Z
transitions:
  - to: ready
    at: 2026-12-06T07:32:22Z
    by: agent-S-0081
  - to: in-progress
    at: 2026-12-06T07:32:22Z
    by: agent-S-0081
  - to: done
    at: 2026-12-06T07:37:14Z
    by: agent-S-0081
stream: S-0081
tags: [herald]
touches: [herald/spec/integration/boot-seed-pg-loss.integration.spec.ts, herald/TESTING.md]
after: [T-0378]
usage:
  source: log
  seconds: 292
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 63
      output: 15969
      cache_read: 4813022
      cache_write: 78817
      cost: 1.8393
---
# T-0380 An integration spec boots herald's store and seeding through a Postgres that drops it, and herald comes up

## Work

Add `herald/spec/integration/boot-seed-pg-loss.integration.spec.ts`. Against a testcontainers Postgres, run `bootConsequent` with the factory `herald/src/server.ts` uses, while the database is unreachable for its first attempt: pause the container and unpause it after a few seconds, or terminate herald's backends while the `template` tables are created. Show that boot ends with the `seed-invite-sent-v1` template seeded once, and that the same run against main's wiring fails as I-0057's instance did.

Update `herald/TESTING.md`: the new behavior and integration specs and the test counts.

It waits for T-0378, whose server wiring it boots.

## Done when

- The spec passes, and a dropped connection during the first attempt no longer stops herald's boot.
- `herald/TESTING.md` lists the specs this story adds and its counts are true.

## Notes
