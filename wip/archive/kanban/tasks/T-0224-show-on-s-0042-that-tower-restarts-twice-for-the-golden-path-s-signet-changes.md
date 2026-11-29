---
id: T-0224
type: task
nature: improvement
title: Show on s-0042 that tower restarts twice for the golden path's signet changes with no container restart and no back-off
status: done
parent: S-0042
owner: bytepunx
created: 2026-11-28T00:03:39Z
updated: 2026-11-29T12:58:20Z
transitions:
  - to: ready
    at: 2026-11-29T12:19:01Z
    by: agent-S-0042
  - to: in-progress
    at: 2026-11-29T12:19:01Z
    by: agent-S-0042
  - to: done
    at: 2026-11-29T12:58:20Z
    by: agent-S-0042
stream: S-0042
tags: [tower, herald, keep]
touches: [integration/README.md]
after: [T-0220, T-0222, T-0223, T-0284]
usage:
  source: log
  seconds: 2359
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 70
      output: 17294
      cache_read: 6266698
      cache_write: 83091
      cost: 2.2642
---
# T-0224 Show on s-0042 that tower restarts twice for the golden path's signet changes with no container restart and no back-off

## Work

Waits for T-0220, T-0222, and T-0223: the live run needs all three images to start the supervisor. herald restarts for its own key rotation in the same run, and keep for the tenant's Stripe config.

- Deploy the branch to its namespace with `flai kluster deploy S-0042 --job`, and run the checks with `flai checks run S-0042 --job`. The golden path sets off tower's restarts after step 1's tenant provisioning and after herald's key rotation in step 5. These are the two exits I-0041 records.
- Record from the namespace:
  - The supervisor's restart line in tower's log, at least twice. Do the same for herald.
  - The tower container's `restartCount`, from `kubectl get pod -o jsonpath`, which stays the same across the run.
  - No `Back-off restarting` event for tower in `kubectl get events`.
  - The time from each restart-lock log line to tower listening again.
- Write what the run showed in `integration/README.md` § "Waiting for the restarts the golden path sets off". Its waits keep their place, because each restart still closes the port for a moment. Name the supervisor, and say that a pod's restart count no longer shows a bundle change.
- If the namespace cannot be had, say so on a thread on S-0042 and leave the task open. Do not tick the story's first criterion on the spec alone.

## Done when

- The checks pass on s-0042 at the branch's head.
- The task's Notes record tower's two supervisor restarts, its unchanged `restartCount`, the absence of a back-off event, and each downtime.
- `integration/README.md` describes the supervisor in the restart section.

## Notes

The planner drafted this task.

flai serve's deploy of s-0042 at 5671aec passed, and so did its checks (golden-path, 2026-11-29T12:23:56Z to 12:26:45Z). The restart wait it depends on is T-0284's.

| Workload | Restart-lock line (UTC) | Supervisor's restart line | Listening again | Down |
|----------|-------------------------|---------------------------|-----------------|------|
| tower, step 1 | 12:24:14.045 | 12:24:16.066 | 12:24:17.310 | 3.27s |
| keep, step 4c | 12:25:21.391 | 12:25:23.413 | 12:25:24.484 | 3.09s |
| tower, step 5 | 12:25:48.001 | 12:25:50.025 | 12:25:51.305 | 3.30s |
| herald, step 5 | 12:25:48.028 | 12:25:50.053 | 12:25:51.330 | 3.30s |

- Each "server exited for a restart -- starting it again" line came from PID 1, the supervisor. The server ran as PIDs 14, 30, and 42 in tower's one container, `tower-849b4c7fc4-wfk7t`.
- The restart counts of tower, herald, and keep stayed 0 across the run (`kubectl get pod`, restartCount).
- `kubectl get events` in s-0042 holds no `BackOff` event. tower's two restarts were 94s apart, well within the kubelet's 10-minute back-off window.
- Each golden-path wait for tower, herald, and keep logged `restarted in its container and is Ready again`.
