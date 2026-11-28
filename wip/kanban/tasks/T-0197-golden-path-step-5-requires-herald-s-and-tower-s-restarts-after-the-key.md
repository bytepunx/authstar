---
id: T-0197
type: task
nature: remediation
title: Golden path step 5 requires herald's and tower's restarts after the key rotation instead of going on without them
status: done
parent: S-0032
owner: bytepunx
created: 2026-11-27T23:38:30Z
updated: 2026-11-28T04:12:47Z
transitions:
  - to: ready
    at: 2026-11-28T04:10:54Z
    by: agent-S-0032
  - to: in-progress
    at: 2026-11-28T04:10:54Z
    by: agent-S-0032
  - to: done
    at: 2026-11-28T04:12:47Z
    by: agent-S-0032
stream: S-0032
tags: [integration]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh, integration/README.md]
usage:
  source: log
  seconds: 113
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 18
      output: 158
      cache_read: 949362
      cache_write: 14471
      cost: 0.3713
---
# T-0197 Golden path step 5 requires herald's and tower's restarts after the key rotation instead of going on without them

## Work

This task waits for no other task. It shares no path with the tower task, so the two run together.

Step 5's `POST /operator/rotate-keys` always changes both herald's and tower's signet bundles, because every rotation makes a new key (`herald/src/routes/operator-rotate-keys.ts`, the pushes at lines 58-85). A restart of both is therefore certain. Today `wait_for_signet_restart` in `integration/scripts/lib.sh` goes on when no restart begins within the 45s settle window (lines 96-98). In I-0027's S-0038 instance, tower took its restart lock at 08:50:38Z, after step 5's invite had already run at 08:50:33Z. Tower then encrypted the invite with the key it booted with, and herald failed with `oaep decoding error`.

- Give `wait_for_signet_restart` a required mode, such as a fifth argument `required`. In that mode, when no restart begins within `SIGNET_RESTART_TIMEOUT_SECONDS`, it dies naming the deployment and its marker instead of going on. The default mode keeps its settle window, so step 1's waits and a rerun that changes no bundle behave as before.
- In `integration/scripts/scenario-golden-path.sh` step 5, call the required mode for herald and for tower, and update the comment above the waits to say why: the rotation always changes both bundles.
- Document the required mode in `integration/README.md`, in the section on the restart wait that D-0060 describes (around line 402).

## Done when

- Step 5 creates the invite only after tower has restarted on the rotated key. When tower never restarts, step 5 fails with a `restart wait:` message that names tower, not with an OAEP error.
- Step 1's waits and `scripts/kluster-deploy.sh`'s call of `wait_for_signet_restart` keep the settle-window behaviour.
- `bash -n` passes on both scripts, and so does `shellcheck` where the host has it.

## Notes
