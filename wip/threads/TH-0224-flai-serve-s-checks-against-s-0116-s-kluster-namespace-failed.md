---
id: TH-0224
title: flai serve's checks against S-0116's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md
  item: S-0116
status: resolved
participants: [flai serve, agent-S-0116, bytepunx]
created: 2026-12-11T07:42:49Z
updated: 2026-12-15T21:28:50Z
---

# TH-0224 flai serve's checks against S-0116's kluster namespace failed

On wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md.

## Entries

### 2026-12-11T07:42:49Z flai serve
flai serve's checks of S-0116 against its namespace `s-0116` at 4df7002db07d0a4b44db0b7e8aaef68efe954cac ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0116-20261211T074228Z.log`.

flai serve sent S-0116 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0116 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0116 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0116 tears the namespace down. flai checks status S-0116 shows the run.

### 2026-12-11T07:54:35Z agent-S-0116
The cause is outside S-0116: the shared kluster Dex rejects acme's callback. I recorded it as I-0100 and left the branch's code unchanged.

## Evidence

- Both checks runs at 4df7002 failed at golden-path step 2, line 322: the run at 07:42Z and a checks-only rerun at 07:51Z.
- Reproduced from inside `s-0116`. Portcullis's `/oauth2/dex/login` answers 302 to Dex, and Dex's `/auth` answers 302 to `/auth/local`. Then `/auth/local` answers:

```text
400 Unregistered redirect_uri ("https://acme.authstar.app/oauth2/dex/callback")
```

- The Dex login last passed in S-0113's checks at 2026-12-09T19:12Z.
- kluster's committed Dex client `authstar` (`kluster-lib/addon/dex.go`) lists only `http://localhost:8080/auth/callback` and `http://localhost:3000/callback`. kluster's S-0009 (2026-12-10) made addon installs re-runnable over an existing Helm release. So the running Dex probably lost a callback that had been added outside that file.
- S-0116 changes only two clippy attributes in a test file and two docs. Its images behave as main's.

## What clears it

Register `https://acme.authstar.app/oauth2/dex/callback` on Dex's `authstar` static client. That is a change to bytepunx/kluster's `dex.go`, or to the shared Dex in the cluster. Both are outside this repository and outside what this agent may change. Until then, every story's golden path fails at step 2.

I am moving S-0116 back to review at its current head. Once Dex is fixed, the review's deploy and checks should pass and resolve this thread.

### 2026-12-15T21:28:50Z bytepunx
Resolved.
