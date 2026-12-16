---
id: T-0402
type: task
nature: improvement
title: integration/README.md states that the in-progress limit stays at most kluster.agent_namespaces, and the check that holds it
status: done
parent: S-0092
owner: bytepunx
created: 2026-12-06T07:25:42Z
updated: 2026-12-07T22:18:23Z
transitions:
  - to: ready
    at: 2026-12-07T22:17:01Z
    by: agent-S-0092
  - to: in-progress
    at: 2026-12-07T22:17:01Z
    by: agent-S-0092
  - to: done
    at: 2026-12-07T22:18:23Z
    by: agent-S-0092
stream: S-0092
tags: [kluster, docs]
touches: [integration/README.md]
after: [T-0398]
usage:
  source: log
  seconds: 82
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 1361
      cache_read: 1245631
      cache_write: 18419
      cost: 0.4222
---
# T-0402 integration/README.md states that the in-progress limit stays at most kluster.agent_namespaces, and the check that holds it

## Work

In `integration/README.md`, section "Story namespaces through flai's `kluster:` block", add a short paragraph on the namespace limit. It waits for T-0398 because it links the check T-0398 writes and states what it enforces.

Say that flai deploys a story in progress into its namespace only while fewer than `kluster.agent_namespaces` stories in progress hold one, 2 by default, since the manifest does not set it. A namespace frees only when its story is accepted, cancelled, moved back, or torn down. So the board's in-progress limit is kept at most that figure, and a story in progress always finds a namespace free. Name I-0049, when the limit was 4 and deploys were refused, and link [`scripts/check-kluster-namespace-room.sh`](../scripts/check-kluster-namespace-room.sh), which fails the scripts tier when the two part. Say that raising the in-progress limit needs the namespace limit raised first, and that the namespace limit is the operator's, set against the cluster's resources.

The same section's first paragraph says flai "deploys each story in review into its own namespace". Make it say that a story's agent asks for its namespace's deploy while the story is in progress, and that flai deploys it again in review.

## Done when

- The section states the rule, names I-0049, and links the check.
- The markdown lint passes on the file.

## Notes

Drafted by the planner. Layer 2, with T-0400.
