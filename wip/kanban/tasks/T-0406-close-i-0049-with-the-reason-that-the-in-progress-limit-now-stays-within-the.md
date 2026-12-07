---
id: T-0406
type: task
nature: improvement
title: Close I-0049 with the reason that the in-progress limit now stays within the namespace limit, after the story's namespace deploys
status: done
parent: S-0092
owner: bytepunx
created: 2026-12-06T07:26:00Z
updated: 2026-12-07T22:23:29Z
transitions:
  - to: ready
    at: 2026-12-07T22:18:51Z
    by: agent-S-0092
  - to: in-progress
    at: 2026-12-07T22:18:51Z
    by: agent-S-0092
  - to: done
    at: 2026-12-07T22:23:29Z
    by: agent-S-0092
stream: S-0092
tags: [kluster, issues]
touches: [design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md]
after: [T-0400, T-0402]
usage:
  source: log
  seconds: 278
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 81
      output: 12982
      cache_read: 5967834
      cache_write: 95205
      cost: 2.1749
---
# T-0406 Close I-0049 with the reason that the in-progress limit now stays within the namespace limit, after the story's namespace deploys

## Work

Show the fix live, then close the issue. It waits for T-0400 and T-0402 because the reason names the check as the tier runs it and the rule as the README states it.

- Ask for the story's own namespace with the MCP tool `kluster_deploy` on S-0092, and hold `wait_for_events` for its outcome. A deploy that is not refused for the namespace limit while another story is in progress is the live half of criterion 1. Record in the story's Notes the line `flai kluster deployments` prints under its table, the stories holding a namespace against the limit, and that no refusal is recorded after 2026-11-28 (`flai kluster deployments --json --with-limit`). If the deploy fails for a reason outside the story, say so in the Notes and leave the live check to the review's deploy (D-0072).
- Close the issue with `flai issue close I-0049 --reason "<reason>"`. The reason says that the refusals came while the in-progress limit was 4 against `kluster.agent_namespaces` 2, that commit 5a31ee7b lowered it to 2, and that `scripts/check-kluster-namespace-room.sh`, run by the scripts tier, now fails when the in-progress limit exceeds the namespace limit.

## Done when

- The story's namespace deployed, or its Notes say why the live check is left to the review's deploy.
- I-0049 is closed with that reason, and `flai check --strict` is clean.

## Notes

Drafted by the planner. Layer 3.
