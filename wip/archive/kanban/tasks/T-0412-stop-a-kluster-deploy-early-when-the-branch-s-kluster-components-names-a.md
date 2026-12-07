---
id: T-0412
type: task
nature: remediation
title: Stop a kluster deploy early when the branch's kluster.components names a component main's manifest lacks
status: done
parent: S-0079
owner: bytepunx
created: 2026-12-06T08:41:25Z
updated: 2026-12-07T22:30:37Z
transitions:
  - to: ready
    at: 2026-12-07T22:28:43Z
    by: agent-S-0079
  - to: in-progress
    at: 2026-12-07T22:28:44Z
    by: agent-S-0079
  - to: done
    at: 2026-12-07T22:30:37Z
    by: agent-S-0079
stream: S-0079
tags: [kluster, scripts]
touches: [scripts/kluster-deploy.sh, scripts/kluster-deploy.test.sh, scripts/README.md, integration/README.md]
usage:
  source: log
  seconds: 113
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 33
      output: 4739
      cache_read: 2218420
      cache_write: 43881
      cost: 0.8686
  strategic:
    - kind: orchestrator
      seconds: 10
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 8
          output: 43
          cache_read: 332743
          cache_write: 27144
          cost: 0.3845
---
# T-0412 Stop a kluster deploy early when the branch's kluster.components names a component main's manifest lacks

## Work

The defect I-0072 records is flai's: `flai kluster deploy` builds and loads the components of the main checkout's `system-flow.yaml`, not the story branch's. As D-0107 records, the fix goes to system-flow. Authstar keeps no copy of flai's image load (TH-0136 declined it, D-0130). What authstar can do is stop such a deploy at once with the remedy, rather than let the chart install wait out its timeout on an image that never reached the cluster.

- In `scripts/kluster-deploy.sh`, before anything is deployed, compare the component names in the worktree's `kluster.components` with those of the main checkout's `system-flow.yaml`, the file flai reads. Find the main checkout with `git worktree list --porcelain`, and let a variable such as `KLUSTER_MAIN_MANIFEST` name another file, for the test. When the worktree names a component the main manifest lacks, stop with a non-zero exit and a message that names each such component, says flai builds and loads only main's components (I-0072), and gives the rule D-0130 records: land the component, its `scripts/kluster-build.sh` case, and its test on main first, the manifest written with `flai manifest set` (D-0139). When the two lists match, or the worktree is the main checkout, go on as before.
- In `scripts/kluster-deploy.test.sh`, add a dry-run case that reproduces I-0072, a worktree manifest with a component the main manifest lacks, and asserts the stop, its exit code, and the component named in its message. Keep the existing cases passing with matching manifests.
- In `scripts/README.md` and `integration/README.md`, where they describe `kluster-deploy.sh` and the build per component, say the same, linking I-0072 and the rule.

Waits for no task: it is the first layer.

## Done when

- [ ] A deploy whose worktree names a component the main manifest lacks stops before any cluster command, naming the component, I-0072, and the land-on-main rule
- [ ] A deploy whose manifests match runs as before
- [ ] `scripts/kluster-deploy.test.sh` reproduces I-0072 under `KLUSTER_DRY_RUN=1` and asserts the stop
- [ ] `scripts/README.md` and `integration/README.md` describe the stop and link I-0072
- [ ] `flai test` on the changed paths passes

## Notes

Drafted by the planner for option (A) on TH-0146, which D-0107 settles: the fix of flai's own read is system-flow's.
