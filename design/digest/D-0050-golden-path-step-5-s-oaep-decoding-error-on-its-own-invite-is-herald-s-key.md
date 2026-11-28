---
id: D-0050
title: "Golden-path step 5's OAEP decoding error on its own invite is herald's key-rotation race (I-0027), outside the story: record an instance and rerun the checks rather than change the branch"
kind: cause
sources: [TH-0059, S-0013, I-0027, S-0015, I-0028, S-0038, S-0032]
topics: [integration, herald, tower, kluster, testing]
paths: [integration/scripts/scenario-golden-path.sh, integration/scripts/lib.sh, tower/src/lib/herald-payload-crypto.ts, design/issues/I-0027-golden-path-step-5-herald-cannot-decrypt-its-own-invite-after-the-key-rotation.md]
date: 2026-11-14
status: active
absorbed_by: ""
asked_again: []
cited: [S-0032]
---

# D-0050 Golden-path step 5's OAEP decoding error on its own invite is herald's key-rotation race (I-0027), outside the story: record an instance and rerun the checks rather than change the branch

S-0032 fixed this on 2026-11-28, and I-0027 is closed. A branch with S-0032's changes should no longer meet the OAEP decoding error at step 5. The guidance below to record an instance and rerun is for a branch without them.

flai serve's checks of S-0013 at b980be4 failed only golden-path step 5, with "herald send-and-verify -- unexpected outcome (communication.failed): payload decryption failed: error:02000079:rsa routines::oaep decoding error" (TH-0059). The other 10 steps passed.

This is not the failure D-0045 describes. S-0013's branch already had S-0017's fix `bab5ba6`, which makes step 5 read only its own invite's outcome. So herald could not decrypt the run's own invite: tower encrypted it with a key herald no longer held. S-0013's agent put it down to "a race between herald's key rotation (the signet admin push earlier in step 5) and the public key tower encrypts with."

It is intermittent. S-0017's checks hit the same error at 09:17Z and passed at 09:23Z, and S-0006's passed at 09:43Z with the same script. S-0013 changed only steward, so its agent did not change the branch. It recorded the failure as I-0027, moved the story back to review, and flai serve's redeploy and checks passed at fd9bf95.

S-0015 hit it again on its first checks run and passed on a rerun at the same commit. Its narrative's Decisions: "Recorded I-0028: golden path's herald send-and-verify failed with an RSA OAEP error on S-0015's first checks run and passed on rerun at the same commit, as S-0013's and S-0017's did. It is not S-0015's change." It then closed I-0028 "as a duplicate of I-0027 (S-0013 recorded it first, and S-0032 remediates it); S-0015's occurrence moved to I-0027."

S-0038 met it on 2026-11-18, after its restart-lock fix (D-0062): "The checks of s-0038 failed only at golden-path step 5 with herald's OAEP decoding error. That is I-0027's rotation race ..., so I bumped I-0027 rather than changing this branch." S-0039, accepted the same day, made step 5 wait for herald's and tower's restarts after the rotation, before the invite (D-0060). That wait still went on when tower's restart began after the 45s settle window.

A story without S-0032 that does not touch herald, tower, or the golden-path script and hits this error should do the same: add an instance to I-0027 with `flai issue bump`, not a new issue, and rerun the checks. Herald and tower restart after the failed run, so their logs from it are gone within minutes.

The fix, as I-0027's close records it: "Golden-path step 5 now requires herald's and tower's restarts after the key rotation (wait_for_signet_restart's required mode, T-0197), so the invite is created only once tower has reloaded the rotated key; before, the wait went on when tower's restart began after the 45s settle window, and tower sealed the invite with its boot-time key. Tower's ephemeral herald payload key now takes version 0, which no herald generation holds (T-0199), so any such stale envelope fails as "no payload key generation 0" rather than an OAEP decoding error." A fresh s-0032 deploy and two reruns at 65cf7a8 each passed step 5. S-0032's narrative records the waits: herald 23s, 36s, and 22s; tower 10s, 18s, and 0s.

So after S-0032, a step-5 failure naming "no payload key generation 0" means tower sealed the invite with its boot-time key, the race I-0027 recorded: S-0032's required wait did not hold.

Source: TH-0059, S-0013, I-0027, S-0015, I-0028, S-0038, S-0032.
