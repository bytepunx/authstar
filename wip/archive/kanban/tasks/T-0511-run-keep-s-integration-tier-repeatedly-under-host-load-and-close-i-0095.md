---
id: T-0511
type: task
nature: remediation
title: Run keep's integration tier repeatedly under host load and close I-0095
status: done
parent: S-0124
owner: bytepunx
created: 2026-12-16T03:22:33Z
updated: 2026-12-17T13:19:32Z
transitions:
  - to: ready
    at: 2026-12-17T13:07:47Z
    by: agent-S-0124
  - to: in-progress
    at: 2026-12-17T13:07:47Z
    by: agent-S-0124
  - to: done
    at: 2026-12-17T13:19:32Z
    by: agent-S-0124
stream: S-0124
tags: [keep, testing]
touches: [design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md, design/issues/summary.md]
after: [T-0509]
usage:
  source: log
  seconds: 705
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 5663
      cache_read: 1871051
      cache_write: 47980
      cost: 0.8714
---
# T-0511 Run keep's integration tier repeatedly under host load and close I-0095

## Work

Show that the fix holds where I-0095 failed. Run `scripts/integration.sh keep` at least 10 times at the host's load, ideally beside another tier such as chronicle's, as S-0100's T-0416 did. Record each run's result and the load average in the narrative, and keep the logs under the worktree's `bin/S-0124/`, which git ignores. If a run fails in `boot-warm-pg-loss.integration.spec.ts`, the fix is incomplete: go back to T-0509's work and do not close the issue.

Once every run passes, close the issue with `flai issue close I-0095 --reason`, saying what fixed it and how many runs passed at what load. That writes the issue file and `design/issues/summary.md`.

It waits for T-0509, whose fix it tests. It can run beside T-0510, since the two share no path.

## Done when

- At least 10 runs of `scripts/integration.sh keep` under load passed, recorded in the narrative.
- I-0095 is closed, with a reason naming the fix and the runs.

## Notes
