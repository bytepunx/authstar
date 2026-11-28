---
id: TH-0094
title: "The board is starved: nothing in ready can start and no backlog story can be promoted"
anchor:
  path: wip/kanban/board.md
status: resolved
participants: [flai serve]
created: 2026-11-27T23:51:12Z
updated: 2026-11-27T23:52:19Z
---

# TH-0094 The board is starved: nothing in ready can start and no backlog story can be promoted

On wip/kanban/board.md.

## Entries

### 2026-11-27T23:51:12Z flai serve
No story in ready can start, no backlog story can be promoted, and 2 in-progress lanes stand idle. flai serve adds an entry here when the list below changes, and resolves this thread once a story can start.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0029 Signet refuses GetServiceConfig on the workload listener, which tower's signetAdmin.getConfig dials: held (overlap): touches integration/README.md, which S-0030 (in progress) touches too, and a trial merge of story/S-0030 at S-0029's base conflicts in scripts/test.sh; starts when S-0030 moves to review, is cancelled, or is sent back.
- S-0032 Golden path step 5: herald cannot decrypt its own invite after the key rotation (OAEP decoding error), intermittently: a draft; finalize it. It waits on TH-0091 Plan for S-0032: require the rotation's restarts in step 5, and give tower's ephemeral key version 0.
- S-0033 Golden path step 4b: keep answers 403 on /_authstar/me/subscription through portcullis, intermittently, on a namespace's first checks run: a draft; finalize it. It waits on TH-0090 Plan for S-0033: keep answers 503 for a degraded token, portcullis logs fail-open, then close I-0038.
- S-0034 herald, keep, and tower throw on a backward wall-clock step in production: node-flakes 2.1.0 refuses clock skew: a draft; finalize it.
- S-0035 flai verify panics with a nil pointer dereference at cmd/verify.go:314 when its close-out job is interrupted: a draft; finalize it.
- S-0036 flai stream sync flags a rebased issue bump as undoing main's change, because the issue's count line changes on both sides: a draft; finalize it.
- S-0037 Harness herald.yaml and keep.yaml point towerBaseUrl at http:// while tower serves only https: a draft; finalize it. It waits on TH-0092 Plan for S-0037: herald, web, and steward call tower over https in the harness, guarded by a check.
- S-0040 Signet never ends a restart-lock stream the client half-closes, so the Node client's lock.release() never resolves: a draft; finalize it.
- S-0041 Additive bumps to a shared issue file raise overlap messages between every story that bumped it, each waking the other story's agent: a draft; finalize it.
- S-0042 Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer: a draft; finalize it.
- S-0043 The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step: a draft; finalize it.
- S-0044 flai verify panics with a nil pointer dereference when its close-out job is terminated mid-tier: a draft; finalize it.
- S-0045 flai serve sends a story back from review when its own restart cancels the story's kluster checks: a draft; finalize it.
- S-0046 signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it: a draft; finalize it.
- S-0047 A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed: a draft; finalize it.
- S-0048 integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout: a draft; finalize it.
- S-0049 Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500: a draft; finalize it. It waits on TH-0089 S-0049: where does the fix to consequent-postgres's own pg pool land?
- S-0050 Overlap messages fire for design/issues/summary.md, a generated file flai regenerates at every rebase: a draft; finalize it.

### 2026-11-27T23:52:19Z flai serve
Resolved: S-0029 Signet refuses GetServiceConfig on the workload listener, which tower's signetAdmin.getConfig dials can be promoted from the backlog, so the board is no longer starved.
