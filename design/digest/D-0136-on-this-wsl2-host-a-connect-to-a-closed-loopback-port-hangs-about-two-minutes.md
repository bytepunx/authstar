---
id: D-0136
title: On this WSL2 host a connect to a closed loopback port hangs about two minutes instead of being refused, so every probe of a local port-forward or the cluster is bounded to two seconds
kind: cause
sources: [TH-0139, T-0331, S-0071]
topics: [kluster, integration, shell, all]
paths: [integration/scripts/scenario-golden-path.sh]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0136 On this WSL2 host a connect to a closed loopback port hangs about two minutes instead of being refused, so every probe of a local port-forward or the cluster is bounded to two seconds

On TH-0139 the operator's golden path into `authstar` ran 45 minutes and ended "ERROR: port-forward to tower:8080 never became ready". Its first `kubectl port-forward` had died at once, on a kubeconfig naming the k3d API's old port (I-0023). The script then probed the local port 20 times, and on this WSL2 host each connect to the closed loopback port hung about two minutes instead of being refused. kubectl's own error was thrown away.

S-0071's agent found it and bounded every probe to two seconds (T-0331, 4ab3011a): `scenario-golden-path.sh` "bounds every connect to the cluster and to a local port-forward". It also made the script print kubectl's error when a port-forward exits, and fall back to the deploy's healed kubeconfig, `.flai-cache/kluster/state/<namespace>/kubeconfig`, when the one it was given does not answer.

So a script that waits on a local port here bounds each connect, such as with curl's `--connect-timeout` or `timeout`, rather than relying on a refused connection to fail fast.

Source: TH-0139 (S-0071), T-0331.
