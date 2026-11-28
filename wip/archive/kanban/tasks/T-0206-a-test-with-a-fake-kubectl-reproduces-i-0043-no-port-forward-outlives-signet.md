---
id: T-0206
type: task
nature: remediation
title: "A test with a fake kubectl reproduces I-0043: no port-forward outlives signet_disconnect"
status: done
parent: S-0046
owner: bytepunx
created: 2026-11-27T23:53:58Z
updated: 2026-11-28T04:13:38Z
transitions:
  - to: ready
    at: 2026-11-28T04:11:51Z
    by: agent-S-0046
  - to: in-progress
    at: 2026-11-28T04:11:51Z
    by: agent-S-0046
  - to: done
    at: 2026-11-28T04:13:38Z
    by: agent-S-0046
stream: S-0046
tags: [scripts, kluster, testing]
touches: [scripts/kluster-signet-forward.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md]
after: [T-0205]
usage:
  source: log
  seconds: 107
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 21
      output: 2044
      cache_read: 2133121
      cache_write: 11635
      cost: 0.5586
---
# T-0206 A test with a fake kubectl reproduces I-0043: no port-forward outlives signet_disconnect

## Work

Write `scripts/kluster-signet-forward.test.sh`, POSIX `sh` under `set -eu`, in the style of `scripts/kluster-teardown.test.sh` and `scripts/test-kluster-kubeconfig.sh`. It needs no cluster:

- Put a fake `kubectl` and a fake `signet` on `PATH` in a scratch folder. The fake `kubectl` answers `create token` with a token, and for `port-forward` writes its own PID to a file in the scratch folder and then `exec sleep` for a long while. The fake `signet` answers `status` with exit 0.
- Source `scripts/lib-kluster.sh` with scratch `FLAI_KLUSTER_STATE`, a `FLAI_KLUSTER_CONTEXT`, and no `KLUSTER_DRY_RUN`, so `signet_connect` takes its live path. Call `signet_connect`, then `signet_disconnect`.
- Fail unless the PID the fake `kubectl` wrote is no longer alive (`kill -0`), and unless the token file is gone. Kill any survivor in the EXIT trap so a failing run leaks nothing.
- Take the library's path from `KLUSTER_LIB_SCRIPT`, defaulting to `scripts/lib-kluster.sh`, so the test can be run against main's copy to show it fails there.

Run it from `scripts/test.sh` in the `scripts` project after `kluster-teardown.test.sh`, add it to the `scripts` tier's `paths` in `system-flow.yaml` as S-0028 did for its test, and give it a row in `scripts/README.md`. It waits for T-0205 because it passes only once the fix is in.

## Done when

- `scripts/kluster-signet-forward.test.sh` passes against the fixed `scripts/lib-kluster.sh`, and fails naming the surviving port-forward when `KLUSTER_LIB_SCRIPT` points at main's copy; record both outcomes in this task's Notes.
- `scripts/test.sh scripts` runs it, and the `scripts` tier's `paths` list it.
- `scripts/README.md` has a row for it.

## Notes
