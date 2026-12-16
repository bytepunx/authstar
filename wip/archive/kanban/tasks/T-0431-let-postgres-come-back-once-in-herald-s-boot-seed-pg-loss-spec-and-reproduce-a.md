---
id: T-0431
type: task
nature: remediation
title: Let Postgres come back once in herald's boot-seed-pg-loss spec, and reproduce a boot that takes a third attempt
status: done
parent: S-0103
owner: bytepunx
created: 2026-12-07T22:17:14Z
updated: 2026-12-16T01:53:04Z
transitions:
  - to: ready
    at: 2026-12-16T01:48:57Z
    by: agent-S-0103
  - to: in-progress
    at: 2026-12-16T01:48:57Z
    by: agent-S-0103
  - to: done
    at: 2026-12-16T01:53:04Z
    by: agent-S-0103
stream: S-0103
tags: [herald, testing]
touches: [herald/spec/integration/boot-seed-pg-loss.integration.spec.ts]
usage:
  source: log
  seconds: 247
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 13
      output: 2698
      cache_read: 718011
      cache_write: 24265
      cost: 0.3917
---
# T-0431 Let Postgres come back once in herald's boot-seed-pg-loss spec, and reproduce a boot that takes a third attempt

## Work

In `herald/spec/integration/boot-seed-pg-loss.integration.spec.ts`, the case "boots on a later attempt and seeds the built-in template once" gives `bootConsequent` a `sleep` that runs `LET_TEMPLATE_STORE_THROUGH`, `DROP EVENT TRIGGER drop_connection_on_template_store`, before every retry. When boot needs a third attempt under host load, the second sleep drops a trigger already gone and boot rejects (I-0080).

- Add a case first that forces a third attempt: a `sleep` that leaves the trigger in place on its first call and lets Postgres come back on its second, through the same helper the existing case uses. Run it against the current helper and see it fail with `event trigger "drop_connection_on_template_store" does not exist`, or record in the story's narrative why it cannot fail that way.
- Make Postgres come back once: `DROP EVENT TRIGGER IF EXISTS drop_connection_on_template_store`, or a `sleep` that drops it only on its first call. Keep the trigger's own definition and the first case, which drops it outside boot, unchanged.
- In the existing case, assert that attempt 1 failed and boot recovered on a later attempt, with the built-in templates seeded once, rather than `attempts` equal to `[1]`. Keep the restart check that seeds nothing again.
- Record each failed attempt's error in `recordingBootLog`, so that a run that takes more attempts names why in its failure.

Waits for nothing: it is the story's first layer.

## Done when

- The new case passes, and failed against the old helper with the error I-0080 names, or the narrative says why it could not.
- `flai test herald/spec/integration/boot-seed-pg-loss.integration.spec.ts` passes, with every case of the file green.
- `herald/src/lib/boot-consequent.ts` is unchanged.

## Notes
