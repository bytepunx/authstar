---
id: I-0041
title: Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer
class: impression
status: closed
count: 1
cost: 5m
first_reported: 2026-11-18T08:51:25Z
last_reported: 2026-11-18T08:51:25Z
updated: 2026-11-29T12:58:35Z
---

# I-0041 Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer

## Description
Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer

## Instances

### 2026-11-18T08:51:25Z
Story: S-0038.
On s-0038 at 56b429b, tower's restart path exited cleanly twice in a row, with exit 0 and reason `Completed`:
- once after step 1's tenant provisioning;
- again at 08:50:42Z, 2s after herald's key rotation changed its bundle at 08:50:40Z.

The kubelet treats any container exit as a restart and backs off. It logged `Back-off restarting failed container tower` at 08:50:47Z and started tower again only at 08:50:52Z, so tower was down about 12s. Herald exited once, at 08:50:42Z, and was listening again at 08:50:44Z, with no back-off.

The hang S-0038 fixed (I-0029) is gone. Kubernetes' CrashLoop back-off (10s, then doubling, reset after 10 minutes up) still adds downtime when a service restarts for several signet changes in quick succession, as the golden path does. S-0039's waits cover it in the harness. Not measured beyond this one run.

## Remediation

Story S-0042 remediates this issue, created from it at 2026-11-21T17:32:44Z.
Closed 2026-11-29T12:58:35Z: Fixed by S-0042 (ADR-0117). tower, herald, and keep run a restart supervisor as PID 1, `dist/restart-supervisor.js`, which starts `dist/server.js` again when it exits with RESTART_EXIT_CODE (75) after the restart lock, so a signet restart never ends the container and the kubelet never backs off. `spec/behavior/restart-supervisor.spec.ts` in each service reproduces two restart exits in a row with the container still running. On s-0042 at 5671aec, tower restarted for golden-path steps 1 and 5, 94s apart, with restartCount 0, no BackOff event, and about 3.3s down each time. chronicle and portcullis still exit their containers on a restart, and that is recorded apart.
