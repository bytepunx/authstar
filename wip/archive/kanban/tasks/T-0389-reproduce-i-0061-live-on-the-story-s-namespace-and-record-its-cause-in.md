---
id: T-0389
type: task
nature: research
title: Reproduce I-0061 live on the story's namespace and record its cause in portcullis/TESTING.md
status: done
parent: S-0083
owner: bytepunx
created: 2026-12-05T20:15:23Z
updated: 2026-12-06T08:32:17Z
transitions:
  - to: ready
    at: 2026-12-06T08:03:26Z
    by: agent-S-0083
  - to: in-progress
    at: 2026-12-06T08:03:26Z
    by: agent-S-0083
  - to: done
    at: 2026-12-06T08:32:17Z
    by: agent-S-0083
stream: S-0083
tags: [portcullis, signet]
touches: [portcullis/TESTING.md, portcullis/crates/authstar-proxy/src/main.rs]
after: [T-0388]
usage:
  source: log
  seconds: 1731
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 92
      output: 26160
      cache_read: 7029172
      cache_write: 122725
      cost: 2.8779
---
# T-0389 Reproduce I-0061 live on the story's namespace and record its cause in portcullis/TESTING.md

## Work

This task waits for T-0388, whose log lines are what tell the causes apart.

Deploy the story's branch with `flai kluster deploy S-0083 --job` and run the checks with `flai checks run S-0083 --job`, or call tower's `POST /operator/tenants/acme/rotate-keys` with `{"keys":["identity-hash"]}` on the namespace yourself. Then read portcullis's log from the rotation on and decide which of these holds:

1. No `signet bundle change noticed` line: the notification never reached portcullis's watch. Check how many signet replicas serve the namespace, since signet's event bus is in-process (`server/internal/api/bus.go` in bytepunx/signet) and a write served by another replica reaches no watcher. Check whether the watch stream reconnected near the rotation, since a notification sent during a reconnect is lost and the watch sends none on connect. Check signet's audit for the `SyncBundle` and `patch_config` writes on portcullis's scope.
2. The notice line but no `waiting for signet restart lock` line: the debounce never ended, so changes kept arriving.
3. The waiting line but no lock-acquired line: portcullis is queued behind a lock another process holds. Name the holder.

Run the deploy twice if the first run does not reproduce it. Write the cause, the evidence (namespace, commit, log lines, the checks log path), and the fix you propose under the live anomaly section of `portcullis/TESTING.md`, next to anomaly #2. When the fix belongs in signet's server or client, which are not in this repository, ask on a thread on S-0083 before going on, recommending where the fix goes.

## Done when

- `portcullis/TESTING.md` names I-0061's cause with its live evidence and the fix proposed.
- Either the fix lies in this repository, or a thread on S-0083 asks where it goes.

## Notes
