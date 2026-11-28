---
id: T-0207
type: task
nature: remediation
title: Close I-0043 saying the port-forward is now kubectl's own PID
status: done
parent: S-0046
owner: bytepunx
created: 2026-11-27T23:54:02Z
updated: 2026-11-28T04:15:22Z
transitions:
  - to: ready
    at: 2026-11-28T04:15:14Z
    by: agent-S-0046
  - to: in-progress
    at: 2026-11-28T04:15:14Z
    by: agent-S-0046
  - to: done
    at: 2026-11-28T04:15:22Z
    by: agent-S-0046
stream: S-0046
tags: [issues]
touches: [design/issues/I-0043-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md, design/issues/summary.md]
after: [T-0206]
usage:
  source: log
  seconds: 8
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 366
      cache_read: 164027
      cache_write: 2585
      cost: 0.0601
---
# T-0207 Close I-0043 saying the port-forward is now kubectl's own PID

## Work

Close I-0043 with `flai issue close I-0043 --reason "<reason>"`. The reason says that `signet_connect` now backgrounds `kubectl` itself, so `signet_disconnect` kills and reaps the port-forward, and that `scripts/kluster-signet-forward.test.sh` reproduces the leak. flai rewrites `design/issues/summary.md`. Then tick the story's criteria the fix and the test verified. It waits for T-0206 because the reason cites that test's passing run.

## Done when

- I-0043's status is closed, with a reason naming the fix and the test.
- `design/issues/summary.md` no longer lists I-0043 as open.
- `flai check --strict` is clean.

## Notes
