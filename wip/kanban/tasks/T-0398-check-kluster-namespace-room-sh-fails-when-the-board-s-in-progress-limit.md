---
id: T-0398
type: task
nature: improvement
title: check-kluster-namespace-room.sh fails when the board's in-progress limit exceeds kluster.agent_namespaces, with a test reproducing I-0049
status: done
parent: S-0092
owner: bytepunx
created: 2026-12-06T07:25:28Z
updated: 2026-12-07T22:16:52Z
transitions:
  - to: ready
    at: 2026-12-07T22:15:53Z
    by: agent-S-0092
  - to: in-progress
    at: 2026-12-07T22:15:53Z
    by: agent-S-0092
  - to: done
    at: 2026-12-07T22:16:52Z
    by: agent-S-0092
stream: S-0092
tags: [kluster, scripts, testing]
touches: [scripts/check-kluster-namespace-room.sh, scripts/check-kluster-namespace-room.test.sh]
usage:
  source: log
  seconds: 59
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 14
      output: 2261
      cache_read: 1039342
      cache_write: 16581
      cost: 0.3788
---
# T-0398 check-kluster-namespace-room.sh fails when the board's in-progress limit exceeds kluster.agent_namespaces, with a test reproducing I-0049

## Work

Write `scripts/check-kluster-namespace-room.sh [board] [manifest]`, POSIX `sh` under `set -eu`, following `scripts/check-integration-tiers.sh`. The arguments default to `wip/kanban/board.md` and `system-flow.yaml` at the repository root. It reads the board's `wip_limits.in-progress` and the manifest's `kluster.agent_namespaces`, taking 2, flai's default, when the manifest does not set it. It exits 0 when the manifest has no `kluster:` block or no in-progress limit is set. It fails, exit 1, when the in-progress limit is greater than the namespace limit, naming both figures, I-0049, and the two ways back: lower the in-progress limit or raise `kluster.agent_namespaces`. It exits 2 when a file is missing.

flai counts only stories in progress against the namespace limit, and an agent asks for its deploy only while its story is in progress. So with the in-progress limit at most the namespace limit, a deploy always finds a namespace free. That is why the limit went from 4 to 2 in commit 5a31ee7b, after which no deploy was refused.

Write `scripts/check-kluster-namespace-room.test.sh`, which runs the check against boards and manifests it writes in a temporary directory:

- in-progress 4 with no `agent_namespaces`, I-0049's configuration of 2026-11-28, fails naming 4 and 2
- in-progress 2 with no `agent_namespaces` passes
- in-progress 3 with `agent_namespaces: 3` passes
- a manifest with no `kluster:` block passes
- the repository's own board and manifest pass

It needs no cluster, Docker, or `node_modules`. This task waits for no other task.

## Done when

- `sh scripts/check-kluster-namespace-room.test.sh` passes, and the repository's board and manifest pass the check.
- The check fails, naming both figures, for in-progress 4 against the default namespace limit of 2.
- `shellcheck` reports nothing on either script.

## Notes

Drafted by the planner. Layer 1.
