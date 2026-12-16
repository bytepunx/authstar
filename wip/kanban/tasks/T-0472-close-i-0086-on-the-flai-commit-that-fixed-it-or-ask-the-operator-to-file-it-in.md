---
id: T-0472
type: task
nature: remediation
title: Close I-0086 on the flai commit that fixed it, or ask the operator to file it in system-flow
status: in-progress
parent: S-0107
owner: bytepunx
created: 2026-12-10T21:53:36Z
updated: 2026-12-16T03:44:13Z
transitions:
  - to: ready
    at: 2026-12-16T03:43:56Z
    by: agent-S-0107
  - to: in-progress
    at: 2026-12-16T03:43:56Z
    by: agent-S-0107
blocked:
  - from: 2026-12-16T03:44:13Z
    reason: "awaiting the operator on TH-0249: record I-0086's fault in system-flow, and waive or reword criterion 1"
stream: S-0107
tags: [integration]
touches: [design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md, design/issues/summary.md]
after: [T-0471]
usage:
  source: log
  seconds: 32
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 2707
      cache_read: 648644
      cache_write: 29105
      cost: 0.4168
---
# T-0472 Close I-0086 on the flai commit that fixed it, or ask the operator to file it in system-flow

## Work

This task waits for T-0471: what it does depends on T-0471's finding in S-0107's Notes, and both change the I-0086 file.

If T-0471 found the cause fixed in the installed flai:

1. Close I-0086 with `flai issue close I-0086 --commit --reason`. The reason names the system-flow story and commit that fixed it, the flai version on the host that carries it, and the upstream test that reproduces it, if there is one.
2. Tick criteria 1 and 2 with `flai criteria tick`. No test is added in authstar: the fault and its test are in flai serve's queue, not here.

If T-0471 found that the cause still occurs:

1. Do not close I-0086. Criterion 1 cannot be met in authstar: no script, test, or document here changes what flai serve answers.
2. Open a thread on S-0107 asking the operator to file the fault in system-flow, naming the lines T-0471 found. Recommend the fix: answer a teardown only with a job of the story that runs, and let it take a waiting checks job's place.
3. Block this task with `flai block --reason` naming the thread. Once it is answered, close I-0086 naming the upstream issue, or do as the answer says.

## Done when

- [ ] I-0086 is closed with a reason that names what fixed it, or this task is blocked on a thread naming the upstream fault
- [ ] `design/issues/summary.md` matches I-0086's status
- [ ] `flai check --strict` and the markdown lint pass

## Notes

Drafted by planner-S-0107.
