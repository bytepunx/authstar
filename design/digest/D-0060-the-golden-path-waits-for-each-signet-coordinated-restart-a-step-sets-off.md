---
id: D-0060
title: The golden path waits for each signet-coordinated restart a step sets off, through lib.sh's wait_for_signet_restart, before its next step (I-0035, fixed by S-0039)
kind: cause
sources: [I-0035, S-0039, I-0030, S-0052, S-0032, S-0029, I-0061, S-0042, S-0083]
topics: [integration, kluster, testing, signet, tower, herald, keep, shell, portcullis, key-rotation]
paths: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh, integration/README.md, design/issues/I-0035-golden-path-s-login-races-tower-s-restart-after-tenant-provisioning-changes-its.md, design/issues/I-0030-the-golden-path-logs-in-while-tower-s-signet-coordinated-restart-after.md, design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md, design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md]
date: 2026-11-18
status: active
absorbed_by: ""
asked_again: []
cited: [S-0032, T-0197, TH-0091]
---

# D-0060 The golden path waits for each signet-coordinated restart a step sets off, through lib.sh's wait_for_signet_restart, before its next step (I-0035, fixed by S-0039)

The golden path's login raced tower's restart after step 1's tenant provisioning changed tower's signet bundle, so portcullis's callback returned 500 (I-0035). S-0039 fixed it in `integration/scripts/lib.sh` and `integration/scripts/scenario-golden-path.sh`.

I-0035's fix, as recorded at its close: "the golden path now waits for each signet-coordinated restart it sets off (integration/scripts/lib.sh's wait_for_signet_restart): after step 1's provisioning, for tower and portcullis, before the login; and after herald's key rotation, for herald and tower, before the invite, so tower encrypts it with the rotated key and step 6 starts once tower is back."

How the wait works, from S-0039's narrative under Decisions:

- Before the step, it takes a restart marker of each workload whose bundle the step changes: pod names and container restart counts.
- A restart counts as begun when the marker changes, a container stops being Ready, or the workload logs its restart-lock line after the step began. The NotReady signal was added because "tower's tcpSocket readiness probe marks it NotReady about 15s into its restart-lock hang, before its restart count rises."
- With no restart begun within a 45s settle window (`SIGNET_RESTART_SETTLE_SECONDS`), it goes on, so a rerun that changes no bundle passes. Once begun, it waits up to 120s (`SIGNET_RESTART_TIMEOUT_SECONDS`) for the marker to change and every container to be Ready, and dies naming the workload otherwise.
- Step 1 waits for tower and portcullis, because `tower/src/routes/provisioning.ts` pushes to both. Step 5 waits for herald and tower, because `herald/src/routes/operator-rotate-keys.ts` pushes to both.

Verified on `s-0039` at 19867b9: the first checks run against fresh tenant state passed 11/11 after waiting 41s for tower's post-provisioning restart, and a rerun with no redeploy passed 11/11.

I-0030, recorded on `story/S-0014`, is the same defect. Its recorded fix: "Duplicate of I-0035, which S-0039 fixed and closed: the golden path now waits for the signet-coordinated restarts it triggers (operator on TH-0063, 2026-11-18)." S-0014, synced onto main with S-0039, then passed its golden path on a fresh `s-0014` deploy (TH-0063, D-0056).

A step that newly changes a service's signet bundle should call the same helper for each workload it changes, rather than sleep or retry. The golden-path failures in tower's restart window that D-0056 and D-0052 describe should no longer occur after step 1 or step 5 once a story's branch has S-0039.

S-0052 added a third caller, step 4c, which waits for keep after it posts keep's Stripe key through web's billing-settings form. Its narrative records under Decisions: "Step 4c's keep restart wait uses the settle window (four arguments), not S-0032's new required wait. A rerun with the same key may push no change that makes keep restart, so the restart is not certain." So a step whose push may change nothing on a rerun calls the helper with its four arguments and lets the settle window pass; the required form S-0032 brings is for a restart the step is certain to set off.

S-0032 gave the helper that required mode and made step 5 use it (T-0197, I-0027's fix, D-0050). With the settle window alone, step 5 went on when tower's restart began after the 45s window, so tower sealed the invite with its boot-time key. Step 5 now requires herald's and tower's restarts, since herald's key rotation always pushes to both. On a fresh s-0032 deploy and two reruns, step 5 waited 23s, 36s, and 22s for herald and 10s, 18s, and 0s for tower, and the invite decrypted each time after tower was Ready again.

S-0029 added step 6b, tower's identity-hash rotation for the tenant, which waited for portcullis at the end of the run with the settle window, not the required form, though a rotation always changes portcullis's bundle, because portcullis began no restart after the rotation (I-0061).

## Step 6b's portcullis wait is required since S-0083

S-0083 (accepted 2026-12-07) fixed I-0061 by bumping portcullis to signet-client 0.7.2 (I-0078, D-0145) and made step 6b's portcullis wait required. I-0061's recorded fix: "Golden-path step 6b's portcullis wait is required; live on s-0083 at 607e6c0, portcullis began its restart 5s after tower's identity-hash rotation and was Ready again in its container (33 passed, 0 failed)." S-0083's narrative under Decisions: "Criterion 1's reproducing test is golden-path step 6b's wait, now required: on signet-client 0.6.0 it fails, since portcullis began no restart, and at 7155f6c it passes live." So every golden-path wait for a restart a step is certain to set off is now required; only step 4c's keep wait keeps the settle form.

S-0042 (accepted 2026-11-29) gave tower, herald, and keep a restart supervisor as PID 1 (ADR-0117), so their signet restarts no longer change the pod's name or restart count, the marker above. Its narrative's Decisions: "wait_for_signet_restart ends only on a changed pod name or restart count, which the supervisor never changes, so it would die on step 5's required waits. It now also counts the listening line logged after the restart-lock line." Since S-0084 (ADR-0121) portcullis and chronicle run one too, so the listening line ends their waits as well.

Source: I-0035, S-0039, I-0030, S-0052, S-0032, S-0029 (`wip/archive/agents/S-0029.md` § Decisions), I-0061, S-0042 (`wip/archive/agents/S-0042.md` § Decisions), S-0083 (`wip/archive/agents/S-0083.md` § Decisions).
