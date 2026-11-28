---
id: I-0043
title: signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it
class: defect
status: closed
count: 1
cost: 5m
first_reported: 2026-11-18T13:07:24Z
last_reported: 2026-11-18T13:07:24Z
updated: 2026-11-28T04:15:20Z
---

# I-0043 signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it

## Description
signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it

## Instances

### 2026-11-18T13:07:24Z
Story: S-0028.
S-0028 (T-0158): `signet_connect` in scripts/lib-kluster.sh starts `kc -n signet port-forward ... &`. `kc` is a shell function, so `$!` is the subshell's PID, and `signet_disconnect` kills that subshell while `kubectl port-forward` lives on as an orphan. A dry run with a fake kubectl left its port-forward running, and a real `kubectl --context k3d-authstar-integration -n signet port-forward deploy/signet 18444:8444` from an earlier deploy or teardown was still running on the host. A later run still reaches signet through the stale forward, so nothing fails yet, but each deploy and teardown leaks one process.

## Remediation

Story S-0046 remediates this issue, created from it at 2026-11-27T23:23:53Z.
Closed 2026-11-28T04:15:20Z: Fixed by S-0046: signet_connect now backgrounds kubectl itself, not the kc function, so the port-forward's PID is kubectl's own, and signet_disconnect kills that PID and waits for it (5859ed95). scripts/kluster-signet-forward.test.sh reproduces the bug with a fake kubectl and fails against the old lib-kluster.sh. The scripts tier runs it (cd66a340). Forwards that earlier runs left orphaned on the host need a one-time manual kill.
