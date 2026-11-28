---
id: I-0027
title: "Golden path step 5: herald cannot decrypt its own invite after the key rotation (OAEP decoding error), intermittently"
class: defect
status: closed
count: 4
cost: 14m
first_reported: 2026-11-14T10:26:37Z
last_reported: 2026-11-18T08:51:16Z
updated: 2026-11-28T04:43:39Z
---

# I-0027 Golden path step 5: herald cannot decrypt its own invite after the key rotation (OAEP decoding error), intermittently

## Description
Golden path step 5: herald cannot decrypt its own invite after the key rotation (OAEP decoding error), intermittently

## Instances

### 2026-11-14T10:26:37Z
Story: S-0013.
flai serve's checks of S-0013 at b980be4 in namespace s-0013 (log ~/.flai/serve/checks/S-0013-20261114T102440Z.log) failed only golden-path step 5: 'herald send-and-verify -- unexpected outcome (communication.failed): payload decryption failed: error:02000079:rsa routines::oaep decoding error'. Every other step passed (10 of 11). S-0013 changes only steward, its tests, and docs; herald, tower, and integration/scripts/scenario-golden-path.sh are as on main, and the branch has S-0017's fix bab5ba6, which narrowed step 5 to its own invite's outcome. So this invite was encrypted with a key herald no longer holds, which points to a race between herald's key rotation (the signet admin push in step 5) and the public key tower encrypts the invite with. It is intermittent: S-0017's checks hit it at 09:17Z and passed at 09:23Z, and S-0006's passed at 09:43Z with the same script. By the time I looked, the namespace's pods were about 2 minutes old (herald and tower had restarted once), so the logs from the failed run were gone.

### 2026-11-14T18:10:13Z
Story: S-0023.
flai serve's kluster checks of S-0023 at ab7d457 (log S-0023-20261114T180934Z) failed golden-path step 5: `herald send-and-verify -- unexpected outcome (communication.failed): payload decryption failed: error:02000079:rsa routines::oaep decoding error`, right after `herald operator key-rotation API` passed. Every other step passed (10 of 11). S-0023 changes no file herald's image holds: its Dockerfile copies only `src`, and S-0023 changes only herald's spec files, `vitest.config.ts`, and `TESTING.md`. flai serve sent S-0023 back from review for it (TH-0066).

### 2026-11-15T05:15:22Z
Story: S-0015.
S-0015's first kluster checks run at e6edbe8 (2026-11-14T10:45Z) failed golden-path step 5 with `payload decryption failed: error:02000079:rsa routines::oaep decoding error`, right after the key-rotation step passed; a rerun at the same commit passed. S-0015 had recorded it as I-0028, now closed as a duplicate of this issue.

### 2026-11-18T08:51:16Z
Story: S-0038.
S-0038's deploy of fresh namespace s-0038 at 56b429b (job S-0038-deploy-20261118T084815Z) failed its checks only at golden-path step 5. At 08:50:33Z herald send-and-verify reported `communication.failed: payload decryption failed: error:02000079:rsa routines::oaep decoding error`. All other steps passed: 10 passed, 1 failed. S-0038 changes only the restart-lock release, and tower and herald both restarted cleanly 2s after their lock at 08:50:40Z, after step 5 had run. So this is the rotation race, not the restart hang.

## Remediation

Story S-0032 remediates this issue, created from it at 2026-11-14T17:29:38Z.
Closed 2026-11-28T04:43:39Z: S-0032 fixed it. Golden-path step 5 now requires herald's and tower's restarts after the key rotation (wait_for_signet_restart's required mode, T-0197), so the invite is created only once tower has reloaded the rotated key; before, the wait went on when tower's restart began after the 45s settle window, and tower sealed the invite with its boot-time key. Tower's ephemeral herald payload key now takes version 0, which no herald generation holds (T-0199), so any such stale envelope fails as "no payload key generation 0" rather than an OAEP decoding error. A fresh s-0032 deploy and two reruns at 65cf7a8 each passed step 5, with tower's restart logged before the invite.
