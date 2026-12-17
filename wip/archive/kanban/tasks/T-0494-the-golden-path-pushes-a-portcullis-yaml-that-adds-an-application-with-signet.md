---
id: T-0494
type: task
nature: remediation
title: The golden path pushes a portcullis.yaml that adds an application with signet bundle push --config-path, and asserts the running portcullis routes the new host
status: done
parent: S-0118
owner: bytepunx
created: 2026-12-16T02:43:39Z
updated: 2026-12-17T09:24:33Z
transitions:
  - to: ready
    at: 2026-12-17T09:11:01Z
    by: agent-S-0118
  - to: in-progress
    at: 2026-12-17T09:11:01Z
    by: agent-S-0118
  - to: done
    at: 2026-12-17T09:24:33Z
    by: agent-S-0118
stream: S-0118
tags: [portcullis, signet, integration]
touches: [integration/scripts/scenario-golden-path.sh, integration/scripts/lib.sh, integration/README.md]
usage:
  source: log
  seconds: 812
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 131
      output: 36267
      cache_read: 13803304
      cache_write: 162254
      cost: 4.5312
---
# T-0494 The golden path pushes a portcullis.yaml that adds an application with signet bundle push --config-path, and asserts the running portcullis routes the new host

## Work

Criterion 2. This reproduces BroadKeep's report in authstar's own harness. The golden path already waits for portcullis to restart after tower's `SyncBundle` writes, in steps 1 and 6b. No step sends portcullis a config the way a consumer does, with the signet CLI.

Add a step after 6b, the last one, so that the restart it waits for disturbs no earlier step:

- Take the config portcullis's bundle holds now. It has the `tenants.acme` keys that tower wrote. Add one application to it, with a host that no earlier step uses.
- Push the result with `signet bundle push <bundle> --config-path <dir>`, as BroadKeep's `make up` does. Use signet CLI v0.12.0 or later. Reach signet the way the harness already reaches it for the namespace. Put a helper in `integration/scripts/lib.sh` if the step needs one.
- Mark portcullis with `restart_mark`, then wait with `wait_for_signet_restart ... required`, which allows the watch's 5 s debounce and the restart lock.
- Request the new host through portcullis. Fail the step if the answer is the unknown-host `404 {"error":"not found"}`.
- When the step fails, print portcullis's log since the push with `service_log_tail`, so the run shows the watch lines T-0493 adds.

Record the step in `integration/README.md`. Run it in the story's namespace with `kluster_deploy` and then `kluster_checks`. Write in this task's Notes whether it fails before the fix, and with what log. If it passes, the push alone does not trigger the fault. The age of portcullis's SVID or stream is then the likely cause, as S-0118's Notes suspect: say so for the fix task.

Waits for no task.

## Done when

- The step is in `scenario-golden-path.sh` and `integration/README.md` lists it.
- The `harness` test tier passes.
- One `kluster_checks` run of the step is recorded in this task's Notes, with its outcome and portcullis's watch lines.

## Notes
