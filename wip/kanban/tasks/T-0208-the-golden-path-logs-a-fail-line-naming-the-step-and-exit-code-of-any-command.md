---
id: T-0208
type: task
nature: remediation
title: The golden path logs a FAIL line naming the step and exit code of any command that stops it
status: done
parent: S-0043
owner: bytepunx
created: 2026-11-27T23:54:17Z
updated: 2026-11-28T04:40:16Z
transitions:
  - to: ready
    at: 2026-11-28T04:38:20Z
    by: agent-S-0043
  - to: in-progress
    at: 2026-11-28T04:38:20Z
    by: agent-S-0043
  - to: done
    at: 2026-11-28T04:40:16Z
    by: agent-S-0043
stream: S-0043
tags: [integration]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh]
usage:
  source: log
  seconds: 116
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 2467
      cache_read: 1984819
      cache_write: 12240
      cost: 0.5413
---
# T-0208 The golden path logs a FAIL line naming the step and exit code of any command that stops it

## Work

`integration/scripts/scenario-golden-path.sh` runs under `set -euo pipefail`. When a `curl` cannot connect, the command substitution around it fails and the script exits before it reaches its own `fail` (I-0032). The log then stops at the step's heading with no PASS or FAIL line.

Add two helpers to `integration/scripts/lib.sh`. Both stay inert until a script calls them, since `provision.sh`, `deploy.sh`, `up.sh`, `down.sh`, `deploy-local.sh`, and `scripts/kluster-deploy.sh` source the file too.

- `step <name>`: logs the step's heading as `log` does now, and records the name as the current step.
- `trap_step_failure`: installs an `ERR` trap. When a command the script does not guard fails, the trap logs `FAIL: <current step>: <command> exited <code> (line <n>)`, with the command from `$BASH_COMMAND`, the code from `$?`, and the line from `$LINENO`. For a `curl` the code is curl's own, 7 when it cannot connect. Then it exits non-zero. It must not replace the scenario's `EXIT` trap, which stops the port-forwards.

In `scenario-golden-path.sh`, call `trap_step_failure` once after the `EXIT` trap. Turn each `log "step …"` heading into `step "…"`. The step names and the PASS, FAIL, and summary lines stay as they are, so a run that passes logs the same lines as before. Every unguarded command is covered this way, the Dex login's `curl`s and the `kubectl exec` calls too, not only the calls to tower.

This task waits for no other.

## Done when

- `step` and `trap_step_failure` exist in `integration/scripts/lib.sh`.
- `scenario-golden-path.sh` installs the trap and names each step with `step`.
- A `curl` to a closed port inside a step makes the script log a `FAIL:` line naming that step and exit code 7, then exit non-zero.
- `bash -n` and `shellcheck` pass on both files.
- `flai test integration/scripts/lib.sh integration/scripts/scenario-golden-path.sh` passes.

## Notes
