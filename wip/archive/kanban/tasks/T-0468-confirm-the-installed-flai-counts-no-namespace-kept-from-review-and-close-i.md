---
id: T-0468
type: task
nature: remediation
title: Confirm the installed flai counts no namespace kept from review, and close I-0049 on system-flow S-0896's fix
status: done
parent: S-0112
owner: bytepunx
created: 2026-12-10T20:40:18Z
updated: 2026-12-17T09:10:29Z
transitions:
  - to: ready
    at: 2026-12-17T04:53:21Z
    by: agent-S-0112
  - to: in-progress
    at: 2026-12-17T04:53:21Z
    by: agent-S-0112
  - to: done
    at: 2026-12-17T09:10:29Z
    by: agent-S-0112
stream: S-0112
tags: [kluster, docs]
touches: [design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/summary.md]
usage:
  source: log
  seconds: 99
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 5692
      cache_read: 2590099
      cache_write: 106438
      cost: 1.4835
---
# T-0468 Confirm the installed flai counts no namespace kept from review, and close I-0049 on system-flow S-0896's fix

## Work

I-0049's cause was in flai, not authstar. A story sent back from review entered in-progress whatever the in-progress limit. Its namespace then counted against `kluster.agent_namespaces`, and a story pulled within the limit was refused a deploy. system-flow S-0896 fixed it under its ADR-0349, and closed system-flow I-0453. A namespace kept from review across a send-back no longer counts.

1. Confirm the host runs the fix. Check that `flai version` names a commit that contains system-flow's 48c288375, S-0896's acceptance. Check that `flai kluster deployments --json --with-limit` answers a `kept` list. Check that no refusal it records after the installed build counts a story sent back from review.
2. Record what you found in the story's Notes: the version, the `kept` field, and the last refusal and its time.
3. Close I-0049 with `flai issue close I-0049 --commit --reason`. The reason names system-flow S-0896, ADR-0349, I-0453, and its reproducing test `TestStoriesSentBackFromReviewDoNotCountAgainstTheLimit`. It also says which flai version on the host carries the fix.

No test is added here. The test that reproduces the fault is upstream, in `flai/internal/serve`, where the fix is.

If step 1 finds a refusal after the build that counted a namespace kept from review, do not close the issue. Record the instance with `flai issue bump`, and ask on a thread on S-0112.

## Done when

- [ ] the installed flai is shown to contain S-0896, with the evidence in S-0112's Notes
- [ ] I-0049 is closed, and its reason names system-flow S-0896, ADR-0349, and the reproducing test
- [ ] `design/issues/summary.md` no longer lists I-0049 as open
- [ ] `flai check --strict` and the markdown lint pass

## Notes

Drafted by planner-S-0112. The evidence for step 1, as of 2026-12-10, is under S-0112's `### Planning`.
