---
id: T-0413
type: task
nature: remediation
title: Transfer I-0072 to system-flow and close it as transferred, as D-0107 records
status: done
parent: S-0079
owner: bytepunx
created: 2026-12-06T08:41:32Z
updated: 2026-12-07T22:31:18Z
transitions:
  - to: ready
    at: 2026-12-07T22:30:51Z
    by: agent-S-0079
  - to: in-progress
    at: 2026-12-07T22:30:51Z
    by: agent-S-0079
  - to: done
    at: 2026-12-07T22:31:18Z
    by: agent-S-0079
stream: S-0079
tags: [kluster, issues]
touches: [design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md]
after: [T-0412]
usage:
  source: log
  seconds: 27
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 1534
      cache_read: 717909
      cache_write: 14200
      cost: 0.2811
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
# T-0413 Transfer I-0072 to system-flow and close it as transferred, as D-0107 records

## Work

D-0107 records the operator's rule: a defect in flai is fixed in system-flow, and its issue here is closed as transferred, naming system-flow's issue and draft story.

- Take system-flow's issue for this defect from TH-0146. When the operator has let this story's agent write to system-flow there, record it in that checkout with `flai issue new`, carrying I-0072's instance (S-0071's `hook` component, never built or loaded by its own deploys) and the fix to build: a story's deploy reads the `kluster:` block of the story branch's head manifest, while `flai kluster promote` keeps reading main's. Otherwise ask on TH-0146 and wait: `safety.md` bars writing another repository unless the operator allows it.
- Close I-0072 with `flai issue close I-0072 --commit --reason "..."`, naming system-flow's issue and draft story, and the early stop T-0412 added meanwhile.

Waits for T-0412, so that the close reason can name the stop it adds.

## Done when

- [ ] System-flow holds an issue for the defect, carrying I-0072's instance and the fix to build
- [ ] I-0072 is closed with a reason naming that issue, its draft story, and T-0412's stop

## Notes

Drafted by the planner for option (A) on TH-0146. Story criterion 1, that the cause no longer occurs, is met only once an installed flai carries system-flow's fix: the plan's thread asks the operator how S-0079 ends.
