---
id: T-0352
type: task
nature: improvement
title: Move the golden path's port-forward helpers into integration/scripts/lib.sh so a test can source them
status: done
parent: S-0080
owner: bytepunx
created: 2026-12-05T19:37:58Z
updated: 2026-12-06T05:24:31Z
transitions:
  - to: ready
    at: 2026-12-06T05:23:57Z
    by: agent-S-0080
  - to: in-progress
    at: 2026-12-06T05:23:57Z
    by: agent-S-0080
  - to: done
    at: 2026-12-06T05:24:31Z
    by: agent-S-0080
stream: S-0080
tags: [integration]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh]
usage:
  source: log
  seconds: 34
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 6
      output: 1745
      cache_read: 394286
      cache_write: 10247
      cost: 0.1917
---
# T-0352 Move the golden path's port-forward helpers into integration/scripts/lib.sh so a test can source them

## Work

S-0071 fixed I-0075's cause in fd2b8bb2: `port_forward` in `integration/scripts/scenario-golden-path.sh` binds-tests each local port with `port_free`, moves to the next free one, writes it back to its variable and the URLs, and waits for kubectl's own `Forwarding from 127.0.0.1:<port>` line. Those helpers sit inline in a 1,200-line script that runs the whole scenario when sourced, so no test can reach them. This task waits for nothing.

Move `port_open`, `port_free`, `port_forward`, and `refresh_port_forward` into `integration/scripts/lib.sh`, which the scenario sources already, with their comments. Keep their behaviour as it is on main. They read state the scenario owns:

- `WORKDIR`, `PF_PIDS`, and `PF_NAMES`, which the caller declares; say so in the comment above `port_forward`.
- `set_urls`, which stays in the scenario: `port_forward` calls it only when it is defined (`declare -F set_urls`).
- `AUTHSTAR_NAMESPACE` and `KLUSTER_KUBE_CONTEXT`, as now.

Leave the scenario's calls, its EXIT trap, and its default ports where they are.

## Done when

- `integration/scripts/lib.sh` defines `port_open`, `port_free`, `port_forward`, and `refresh_port_forward`, and `scenario-golden-path.sh` defines none of them.
- `bash -n` and shellcheck pass on both files, and `flai test` on them passes, the `harness` tier included.

## Notes
