---
id: T-0224
type: task
nature: improvement
title: Show on s-0042 that tower restarts twice for the golden path's signet changes with no container restart and no back-off
status: backlog
parent: S-0042
owner: bytepunx
created: 2026-11-28T00:03:39Z
updated: 2026-11-28T00:03:39Z
transitions: []
stream: S-0042
tags: [tower, herald, keep]
touches: [integration/README.md]
after: [T-0220, T-0222, T-0223]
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
