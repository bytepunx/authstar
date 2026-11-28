---
id: T-0200
type: task
nature: remediation
title: Verify step 5 on a fresh s-0032 deploy and reruns, then close I-0027
status: done
parent: S-0032
owner: bytepunx
created: 2026-11-27T23:38:43Z
updated: 2026-11-28T04:43:43Z
transitions:
  - to: ready
    at: 2026-11-28T04:13:48Z
    by: agent-S-0032
  - to: in-progress
    at: 2026-11-28T04:13:48Z
    by: agent-S-0032
  - to: done
    at: 2026-11-28T04:43:43Z
    by: agent-S-0032
stream: S-0032
tags: [integration]
touches: [design/issues/I-0027-golden-path-step-5-herald-cannot-decrypt-its-own-invite-after-the-key-rotation.md, design/issues/summary.md]
after: [T-0197, T-0199]
usage:
  source: log
  seconds: 1795
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 44
      output: 483
      cache_read: 3767745
      cache_write: 11203
      cost: 1.4561
---
# T-0200 Verify step 5 on a fresh s-0032 deploy and reruns, then close I-0027

## Work

This task waits for T-0197 and T-0199, because it runs the golden path with both changes in tower's image and the scenario script.

I-0027's instances failed on a namespace's first checks run, which is when tower still holds its boot-time ephemeral key.

- Deploy a fresh `s-0032` namespace with `flai kluster deploy S-0032 --job`, then run its checks with `flai checks run S-0032 --job`. Run the checks at least twice more with no redeploy.
- In each run's log, read step 5's `restart wait:` lines. Confirm that tower restarted before the invite was created, and record the wait's duration in the narrative.
- When every run passes step 5, close the issue with `flai issue close I-0027 --reason`, saying what fixed it: step 5 now requires the rotation's restarts (T-0197), and tower's ephemeral key no longer shares a version with herald's keys (T-0199).

## Done when

- A fresh deploy and two reruns each pass golden-path step 5, and their logs show tower's restart before the invite.
- I-0027 is closed with a reason that names the fix, and `design/issues/summary.md` no longer lists it as open.

## Notes
