---
id: T-0196
type: task
nature: remediation
title: Golden path step 4b names a 503 from /_authstar/me/subscription as tower unreachable in its FAIL line
status: done
parent: S-0033
owner: bytepunx
created: 2026-11-27T23:38:25Z
updated: 2026-11-28T04:26:59Z
transitions:
  - to: ready
    at: 2026-11-28T04:26:46Z
    by: agent-S-0033
  - to: in-progress
    at: 2026-11-28T04:26:46Z
    by: agent-S-0033
  - to: done
    at: 2026-11-28T04:26:59Z
    by: agent-S-0033
stream: S-0033
tags: [integration]
touches: [integration/scripts/scenario-golden-path.sh]
after: [T-0194]
usage:
  source: log
  seconds: 13
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 1688
      cache_read: 469437
      cache_write: 11145
      cost: 0.2067
---
# T-0196 Golden path step 4b names a 503 from /_authstar/me/subscription as tower unreachable in its FAIL line

## Work

Step 4b in `integration/scripts/scenario-golden-path.sh` fails on anything but a 200 and prints only the status and body. I-0038's 403 looked like an authorization fault when tower was simply down.

- When step 4b gets 503, make the `fail` line say that keep saw a degraded token, meaning portcullis could not reach tower, and name tower's pod restarts as what to read next.
- Leave the 200 contract and the other failures as they are. Add no retry: a tower that is down after step 1's `wait_for_signet_restart` is a fault the run must report.

Waits for T-0194, because it reads the 503 that T-0194 makes keep answer.

## Done when

- A 503 on step 4b prints a `FAIL:` line naming tower as unreachable, and a 403 still prints the status and body as it does now.
- `flai test integration/scripts/scenario-golden-path.sh` passes, its shellcheck and lint tiers included.

## Notes

D-0052 traced earlier instances of this symptom to tower's restart window. S-0038 bounded that window, and S-0039 made step 1 wait for tower's restart before step 2.
