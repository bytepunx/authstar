---
id: T-0331
type: task
nature: remediation
title: The golden path's port-forwards and kubectl calls run on KLUSTER_KUBE_CONTEXT and stop in seconds, with kubectl's error, when a port-forward ends
status: done
parent: S-0071
owner: bytepunx
created: 2026-12-04T21:01:16Z
updated: 2026-12-04T22:26:55Z
transitions:
  - to: ready
    at: 2026-12-04T21:01:24Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-04T21:01:32Z
    by: agent-S-0071
  - to: ready
    at: 2026-12-04T21:09:06Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-04T22:21:05Z
    by: agent-S-0071
  - to: done
    at: 2026-12-04T22:26:55Z
    by: agent-S-0071
stream: S-0071
tags: []
touches: [integration/scripts/scenario-golden-path.sh, integration/scripts/lib.sh]
usage:
  source: log
  seconds: 804
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 129
      output: 6844
      cache_read: 2340764
      cache_write: 38453
      cost: 0.897
---
# T-0331 The golden path's port-forwards and kubectl calls run on KLUSTER_KUBE_CONTEXT and stop in seconds, with kubectl's error, when a port-forward ends

## Work

The operator's run of the golden path into `authstar` (TH-0139) stalled 45 minutes at "starting port-forwards" and died with "port-forward to tower:8080 never became ready". On this WSL2 host (mirrored networking), a connect to a closed loopback port drops the SYN instead of refusing it. Each of the 20 unbounded `/dev/tcp` probes therefore waited out the kernel's SYN retries, about two minutes. kubectl port-forward had already ended, and its output was lost with the work directory. The port-forward and the script's other plain `kubectl` calls ignored `KLUSTER_KUBE_CONTEXT`, so a kubeconfig whose current context is not the kluster's sends them elsewhere.

Route `port_forward`, the `kubectl exec` calls, and lib.sh's `admin_token` through lib.sh's `kube`. Bound each probe to two seconds, and stop as soon as kubectl exits, logging its last lines.

Then s-0071's checks at 045fb46e failed 11 steps with 403s while the operator's run into `authstar` held the same fixed local ports. The checks' kubectl could not bind 19443, but its probe reached the operator's forward, so s-0071's checks spoke to `authstar`'s tower; s-0071's tower log shows none of their requests. `port_forward` now takes the first free local port from its default and waits for kubectl's own `Forwarding from 127.0.0.1:<port>` line.

## Done when

- [ ] `port_forward`, the `kubectl exec` calls, and lib.sh's `admin_token` run on `KLUSTER_KUBE_CONTEXT` when it is set.
- [ ] Each probe of a local port is bounded to two seconds, and `port_forward` stops as soon as its kubectl exits, logging kubectl's last lines.
- [ ] With a context that does not exist, the scenario stops within seconds and names kubectl's error.
- [ ] `port_forward` takes a free local port when its default is held, and waits for kubectl's own line. The golden path passes in s-0071.

## Notes

- 2026-12-04T21:09:06Z: moved to ready: its last check, the golden path passing in s-0071 at the head, waits on flai kluster up (TH-0139, I-0074).
- A bad context stops the scenario in 2s with `error: context "no-such-context" does not exist`. A kubeconfig that answers on neither the given file nor the healed copy stops it in 0s.
- With 19443, 19080, and 19081 held (by the operator's run into `authstar`, at 22:20Z), a run in s-0071 logged "local port 19443 is in use; port-forward to tower on 19444", and the same for portcullis (19082) and dex (19083).
