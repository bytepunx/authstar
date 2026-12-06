---
id: T-0353
type: task
nature: remediation
title: "A test reproduces I-0075 without a cluster: a port another run holds is skipped, and only kubectl's own line counts as forwarding"
status: done
parent: S-0080
owner: bytepunx
created: 2026-12-05T19:38:07Z
updated: 2026-12-06T05:28:02Z
transitions:
  - to: ready
    at: 2026-12-06T05:24:41Z
    by: agent-S-0080
  - to: in-progress
    at: 2026-12-06T05:24:41Z
    by: agent-S-0080
  - to: done
    at: 2026-12-06T05:28:02Z
    by: agent-S-0080
stream: S-0080
tags: [integration, testing]
touches: [scripts/golden-path-port-forward.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md, integration/README.md]
after: [T-0352]
usage:
  source: log
  seconds: 201
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 8199
      cache_read: 1852704
      cache_write: 48147
      cost: 0.9007
---
# T-0353 A test reproduces I-0075 without a cluster: a port another run holds is skipped, and only kubectl's own line counts as forwarding

## Work

Write `scripts/golden-path-port-forward.test.sh`, in the manner of `scripts/kluster-signet-forward.test.sh`: no cluster, a fake `kubectl` first on `PATH`, and no process left behind. It waits for T-0352, since it sources the helpers T-0352 moves into `integration/scripts/lib.sh`.

It sources `lib.sh` (or the file `PORT_FORWARD_LIB` names), declares `WORKDIR`, `PF_PIDS`, and `PF_NAMES`, and checks these cases:

1. Another run's forward: a loopback listener holds the port the variable names, standing in for the operator's run into authstar. `port_forward` must take the next free port, write it to the variable and, through `set_urls`, to the URL, and return only after the fake kubectl prints `Forwarding from 127.0.0.1:<that port>`. Before fd2b8bb2 the probe reached the listener and the run went on against the wrong namespace.
2. A fake kubectl that exits without its line: `port_forward` must fail, naming the service, and must not return success because something answers on the port.
3. A fake kubectl that keeps running but never prints its line: `port_forward` must fail once its wait runs out.

Run it from `scripts/test.sh` under the `harness` name, add it to the `harness` tier's `paths` in `system-flow.yaml` so `flai test` runs it when it changes, add its row to `scripts/README.md`, and say in `integration/README.md`'s golden-path section that two runs at once each take free local ports and log the port they moved to.

## Done when

- `scripts/golden-path-port-forward.test.sh` passes, and fails in case 1 when `port_free` is made to report every port free.
- `scripts/test.sh harness` runs it, and `flai test` on its path passes.
- `scripts/README.md` and `integration/README.md` describe it and the behaviour it guards.

## Notes
