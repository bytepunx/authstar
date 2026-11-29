---
id: T-0225
type: task
nature: improvement
title: "Close I-0041 with what fixed it: the restart supervisor in tower, herald, and keep"
status: done
parent: S-0042
owner: bytepunx
created: 2026-11-28T00:03:45Z
updated: 2026-11-29T12:58:42Z
transitions:
  - to: ready
    at: 2026-11-29T12:58:30Z
    by: agent-S-0042
  - to: in-progress
    at: 2026-11-29T12:58:30Z
    by: agent-S-0042
  - to: done
    at: 2026-11-29T12:58:42Z
    by: agent-S-0042
stream: S-0042
tags: [tower]
touches: [design/issues/I-0041-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md, design/issues/summary.md]
after: [T-0221, T-0224]
usage:
  source: log
  seconds: 12
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 3
      output: 644
      cache_read: 233325
      cache_write: 3094
      cost: 0.0843
---
# T-0225 Close I-0041 with what fixed it: the restart supervisor in tower, herald, and keep

## Work

Waits for T-0224, whose live run is the evidence the reason cites, and for T-0221, whose ADR the reason names.

- Run `flai issue close I-0041 --reason "<reason>"`. The reason names three things:
  - the restart supervisor in tower, herald, and keep, and the ADR;
  - the specs that reproduce two restarts in a row with PID 1 still running;
  - the s-0042 run, with tower's unchanged `restartCount` and no back-off event.
- The reason also says that chronicle and portcullis still exit, and names the stories that will take them up, if the operator drafts them.

## Done when

- I-0041 is closed, and `design/issues/summary.md` no longer lists it as open.
- The story's second criterion is ticked.

## Notes

The planner drafted this task.
