---
id: D-0135
title: The golden path's port-forwards take the first free local port from the default, wait for kubectl's own Forwarding from line, and stop the run with kubectl's error when it exits, so two runs at once never test each other's namespace (I-0075)
kind: decision
sources: [TH-0139, I-0075, T-0331, S-0071, S-0080, T-0352, T-0353]
topics: [kluster, integration, shell, all]
paths: [integration/scripts/scenario-golden-path.sh, integration/scripts/lib.sh, scripts/golden-path-port-forward.test.sh]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: [S-0080, TH-0148]
---

# D-0135 The golden path's port-forwards take the first free local port from the default, wait for kubectl's own Forwarding from line, and stop the run with kubectl's error when it exits, so two runs at once never test each other's namespace (I-0075)

The golden path used fixed local ports for its port-forwards (tower on 19443, and so on). When two runs overlapped, the second run's kubectl could not bind them, but its readiness probe found the first run's forwards answering, so it tested the other run's namespace with its own tokens and failed with 403s. S-0071's checks in `s-0071` failed 11 steps that way while the operator's run into `authstar` held the ports, and s-0071's tower logged none of their requests (I-0075).

S-0071 fixed it in `integration/scripts/scenario-golden-path.sh` (`port_forward`, T-0331, fd2b8bb2): each port-forward takes the first free local port from the one its variable names, and counts as ready only when kubectl's log holds `Forwarding from 127.0.0.1:<port>` and the process is alive. A kubectl that exits stops the script at once and prints its error. The port-forwards and `kubectl exec` calls run on `KLUSTER_KUBE_CONTEXT` when it is set.

S-0080 moved the port-forward helpers into `integration/scripts/lib.sh` (T-0352), so a test can source them, and added `scripts/golden-path-port-forward.test.sh` (T-0353), run by the harness tier. It reproduces the shared-port case without a cluster: a port another run holds is skipped, and only kubectl's own line counts as forwarding. It fails against the pre-fix `port_forward`. I-0075 was closed naming S-0071's fix and S-0080's test. So a change to these helpers runs that test, not a kluster run, to prove the shared-port case.

A later change routed the port-forwards through a shell function, and the script's exit then no longer stopped them, so every run left its kubectl port-forwards running (fixed in bf39def0). So a change to how the golden path starts its port-forwards checks that the exit trap still stops them. Stray forwards from an earlier run are stopped with `pkill -f 'kubectl.*port-forward -n (<namespace>|dex) svc/'`.

Source: TH-0139 (S-0071), I-0075, T-0331, S-0080 (T-0352, T-0353).
