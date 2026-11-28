---
id: T-0205
type: task
nature: remediation
title: signet_connect backgrounds kubectl itself, so signet_disconnect stops the port-forward and reaps it
status: done
parent: S-0046
owner: bytepunx
created: 2026-11-27T23:53:48Z
updated: 2026-11-28T04:11:40Z
transitions:
  - to: ready
    at: 2026-11-28T04:11:09Z
    by: agent-S-0046
  - to: in-progress
    at: 2026-11-28T04:11:09Z
    by: agent-S-0046
  - to: done
    at: 2026-11-28T04:11:40Z
    by: agent-S-0046
stream: S-0046
tags: [scripts, kluster, signet]
touches: [scripts/lib-kluster.sh]
usage:
  source: log
  seconds: 31
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 1180
      cache_read: 529144
      cache_write: 8338
      cost: 0.1939
---
# T-0205 signet_connect backgrounds kubectl itself, so signet_disconnect stops the port-forward and reaps it

## Work

In `scripts/lib-kluster.sh`, `signet_connect` starts `kc -n signet port-forward ... &`. `kc` is a shell function, so the shell forks a subshell to run it, `$!` is that subshell's PID, and `signet_disconnect` kills the subshell while `kubectl port-forward` lives on as an orphan (I-0043).

- In `signet_connect`'s live path, background `kubectl --context "$FLAI_KLUSTER_CONTEXT" -n signet port-forward deploy/signet ...` itself, not `kc`, so `$!` is kubectl's own PID. The dry-run path keeps calling `kc`, which prints the command and backgrounds nothing.
- In `signet_disconnect`, after `kill`, `wait` for that PID (ignoring its status) so the forward has exited before the script does, then clear `KLUSTER_SIGNET_PF_PID`.
- Keep the comment above each function true: say why kubectl is called directly there.

`scripts/kluster-signet.sh` and `scripts/kluster-teardown.sh` call these through their EXIT traps and need no change. This task waits for none.

## Done when

- `signet_connect`'s live path backgrounds `kubectl` directly and records its PID in `KLUSTER_SIGNET_PF_PID`.
- `signet_disconnect` kills that PID and waits for it, and still removes the token file.
- `shellcheck scripts/lib-kluster.sh` reports nothing new, and `scripts/test.sh scripts` passes.

## Notes
