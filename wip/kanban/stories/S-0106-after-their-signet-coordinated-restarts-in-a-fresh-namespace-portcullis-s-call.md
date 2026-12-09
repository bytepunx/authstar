---
id: S-0106
type: story
nature: remediation
title: After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps
status: backlog
owner: bytepunx
created: 2026-12-08T05:30:03Z
updated: 2026-12-09T00:44:54Z
transitions: []
tags: [herald, portcullis, chart, integration]
topics: [kluster, integration, testing]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh, integration/README.md, herald/src/lib/boot-consequent.ts, herald/spec/behavior/boot-consequent.spec.ts, herald/TESTING.md, chart/templates/herald/deployment.yaml, portcullis/crates/authstar-middleware/src/identities.rs, portcullis/crates/authstar-middleware/tests/integration_tests.rs, portcullis/TESTING.md, design/tech/tech-stack.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 70
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 63
          output: 11248
          cache_read: 3438232
          cache_write: 53942
          cost: 1.7467
    - kind: orchestrator
      seconds: 33
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 19
          output: 131
          cache_read: 638671
          cache_write: 104181
          cost: 0.7935
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-08T05:30:03Z
  value: 75
  by: planner-S-0106
  at: 2026-12-09T00:18:49Z
forecast:
  duration: 1h
  delivery: 2026-12-09T11:05:00Z
  basis: "flai forecast's 33m (129 s per unit over 23 done large-band remediations, size 15) raised to 1h: S-0081, the herald half alone, took 1956 s, and this story spans herald, portcullis, the chart, and the golden path, with a kluster deploy and checks run to verify."
  by: planner-S-0106
  at: 2026-12-09T00:18:49Z
finalized:
  by: bytepunx
  at: 2026-12-09T00:44:54Z
---
# S-0106 After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps

## Goal

This story remediates [I-0084](../../../design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md), "After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0084 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0084 is closed with `flai issue close I-0084 --reason` saying what fixed it

## Tasks
- T-0454 The golden path prints the failing service's previous log and a Postgres snapshot when a restart wait or the login fails
- T-0455 Herald's boot retries within a 90 s deadline in one container, and herald has a startup probe like tower's
- T-0456 Portcullis gives tower's identity resolution 15 s instead of 5 s, so a login survives a short Postgres stall in tower
- T-0457 The golden path passes in the story's kluster namespace, and I-0084 is closed with what fixed it

## Notes

Cost of delay inputs set by flai from I-0084. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T23:15:23Z, 0.3 days before this story; under one cycle counts as one).

### Planning

Proposed remediation, from I-0084's one instance (S-0093's checks at 2026-12-07T23:11Z, log `~/.flai/serve/checks/S-0093-20261207T231133Z.log`):

- The instance falls in the hour [I-0093](../../../design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md) records, when four namespaces deployed and ran checks against the one shared Postgres; I-0093 names S-0093's run. The same run's keep webhook also passed its 20 s deadline, and step 3 found the account the failed login's resolve created, so tower's resolve finished late. The likely cause is a shared-Postgres stall longer than the services' bounds, not a regression of I-0051 or I-0057's code.
- Portcullis gives tower's `POST /identities/resolve` 5 s in all (`RESOLVE_TIMEOUT`, `portcullis/crates/authstar-middleware/src/identities.rs`), with no retry, and answers the login 500. A retry is unsafe: tower's resolve of a new identity is not safe to run twice at once (`tower/src/routes/identities.ts`'s find-then-create would make two accounts). The fix widens the budget instead, keeping tower's 2 s and 4 s bounds under it.
- Herald's boot makes 5 attempts over about 15 s (`herald/src/lib/boot-consequent.ts`), then exits 1, and the kubelet's back-off follows; herald has no startup probe, so a stall of a minute costs more than the golden path's 120 s wait. The fix retries within a boot deadline in one container and gives herald a startup probe like tower's.
- The cause cannot be measured from here: no script records Postgres's state on a failure. The golden path gains that record, so a further instance says whether Postgres stalled and why.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `integration/scripts/lib.sh`, `integration/scripts/scenario-golden-path.sh`, `integration/README.md` | layout: the restart wait and login step that fail, and the doc of the restart waits |
| `herald/src/lib/boot-consequent.ts`, `herald/spec/behavior/boot-consequent.spec.ts`, `herald/TESTING.md` | layout: herald's boot retry, its spec, and its "Postgres connection loss at boot" section |
| `chart/templates/herald/deployment.yaml` | layout: herald's probes; tower's startup probe is in its own deployment |
| `portcullis/crates/authstar-middleware/src/identities.rs`, `portcullis/crates/authstar-middleware/tests/integration_tests.rs`, `portcullis/TESTING.md` | layout: the resolve timeout, the mock-tower tests, and the resolve path's doc |
| `design/tech/tech-stack.md` | design: it states herald's 5 attempts and portcullis's 5 s bound |
| `design/issues/I-0084-…md`, `design/issues/summary.md` | goal: closing I-0084 |

`flai touches suggest` listed no co-change above 5 % that the tasks need. `herald/src/server.ts` (2 %) is left out: the deadline lives in `boot-consequent.ts`. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast 1h, raised from flai's 33m: S-0081, the herald half alone, took 1956 s of agent time; this story spans three components and ends with a kluster deploy and a golden-path checks run.
- Cost of delay 75 USD a week stands as `flai cod` works it from the inputs: 30m lost per 168h cycle at 150 USD an hour. I-0093's instances share the cause but are not counted here.
