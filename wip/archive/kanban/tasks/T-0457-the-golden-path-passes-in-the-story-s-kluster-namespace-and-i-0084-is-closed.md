---
id: T-0457
type: task
nature: remediation
title: The golden path passes in the story's kluster namespace, and I-0084 is closed with what fixed it
status: done
parent: S-0106
owner: bytepunx
created: 2026-12-09T00:19:36Z
updated: 2026-12-09T01:07:21Z
transitions:
  - to: ready
    at: 2026-12-09T01:04:46Z
    by: agent-S-0106
  - to: in-progress
    at: 2026-12-09T01:04:46Z
    by: agent-S-0106
  - to: done
    at: 2026-12-09T01:07:14Z
    by: agent-S-0106
stream: S-0106
tags: [integration]
touches: [design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/summary.md, design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md]
after: [T-0454, T-0455, T-0456]
usage:
  source: log
  seconds: 148
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 8
      output: 1930
      cache_read: 643380
      cache_write: 8858
      cost: 0.2289
---
# T-0457 The golden path passes in the story's kluster namespace, and I-0084 is closed with what fixed it

## Work

- Deploy the story to its kluster namespace (`kluster_deploy`, or `flai kluster deploy S-0106 --job`) and run the checks (`kluster_checks`, or `flai checks run S-0106 --job`) at least once.
- Read the login step, herald's Ready time after its step-5 restart, and, on any failure, the log tail and Postgres snapshot T-0454 prints. Record them in the narrative.
- Close I-0084 with `flai issue close I-0084 --reason`, naming the three changes, their specs, and the checks run that passed. Leave I-0093 open: shared-Postgres contention across namespaces is its own issue.

It waits for T-0454, T-0455, and T-0456, whose changes it verifies.

## Done when

- A golden-path checks run in the story's namespace passes the login and herald steps at the story's head, or, when no namespace is free, the story's Notes say so and leave it to the review's deploy and checks.
- I-0084 is closed with a reason that says what fixed it.

## Notes

- 2026-12-09T01:04Z: `kluster_deploy` refused: S-0099 and S-0100 hold the two agent namespaces `kluster.agent_namespaces` allows, and one frees only at acceptance, cancellation, or teardown. The golden-path run is left to the review's deploy and checks, as the refusal says. I-0084 is closed on the reproducing specs.
