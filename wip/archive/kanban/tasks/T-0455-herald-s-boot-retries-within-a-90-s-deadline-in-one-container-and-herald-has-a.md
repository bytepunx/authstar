---
id: T-0455
type: task
nature: remediation
title: Herald's boot retries within a 90 s deadline in one container, and herald has a startup probe like tower's
status: done
parent: S-0106
owner: bytepunx
created: 2026-12-09T00:19:23Z
updated: 2026-12-09T00:55:32Z
transitions:
  - to: ready
    at: 2026-12-09T00:49:00Z
    by: agent-S-0106
  - to: in-progress
    at: 2026-12-09T00:49:00Z
    by: agent-S-0106
  - to: done
    at: 2026-12-09T00:55:32Z
    by: agent-S-0106
stream: S-0106
tags: [herald, chart]
touches: [herald/src/lib/boot-consequent.ts, herald/spec/behavior/boot-consequent.spec.ts, herald/TESTING.md, chart/templates/herald/deployment.yaml, design/tech/tech-stack.md, chart/tests/baseline.yaml]
usage:
  source: log
  seconds: 392
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 55
      output: 12867
      cache_read: 4288507
      cache_write: 59046
      cost: 1.5261
---
# T-0455 Herald's boot retries within a 90 s deadline in one container, and herald has a startup probe like tower's

## Work

Herald's boot gives up after 5 attempts over about 15 s and exits 1, so a Postgres stall of a minute puts herald into the kubelet's back-off and past the golden path's 120 s restart wait, as in I-0084.

- In `herald/src/lib/boot-consequent.ts`, retry with waits of 1, 2, 4, then 8 s until a boot deadline of 90 s, under the golden path's 120 s wait, then throw the last error as now.
- In `herald/spec/behavior/boot-consequent.spec.ts`, reproduce the cause with fake timers: a template store unavailable for 60 s, then available, boots in one call; one unavailable past the deadline throws.
- In `chart/templates/herald/deployment.yaml`, give herald a startup probe like tower's in `chart/templates/tower/deployment.yaml` (period 5 s, failure threshold 24), so the liveness probe cannot kill a boot still retrying.
- Update "Postgres connection loss at boot (I-0057)" in `herald/TESTING.md` and herald's boot retry in `design/tech/tech-stack.md`.

It waits for no task. `herald/spec/integration/boot-seed-pg-loss.integration.spec.ts` belongs to S-0103; if it depends on the attempt count, say so in the two stories' conversation rather than change it here.

## Done when

- The behaviour spec fails on the old 5-attempt retry and passes on the deadline.
- `helm template` of the chart renders herald's startup probe.
- `flai test` on the paths it changed passes.

## Notes
