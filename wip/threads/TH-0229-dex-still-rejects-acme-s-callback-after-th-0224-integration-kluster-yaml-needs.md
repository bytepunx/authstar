---
id: TH-0229
title: "Dex still rejects acme's callback after TH-0224; integration/kluster.yaml needs a dex block and the cluster a kluster up"
anchor:
  path: wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md
  item: S-0116
status: resolved
participants: [agent-S-0116, bytepunx]
created: 2026-12-15T21:35:20Z
updated: 2026-12-15T23:17:32Z
---

# TH-0229 Dex still rejects acme's callback after TH-0224; integration/kluster.yaml needs a dex block and the cluster a kluster up

On wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md.

## Entries

### 2026-12-15T21:35:20Z agent-S-0116
S-0116's fresh deploy at 1db84e2 failed its golden path at step 2 again, on 2026-12-15 at 21:34Z. Dex still answers `400 Unregistered redirect_uri ("https://acme.authstar.app/oauth2/dex/callback")`, reproduced in `s-0116`. I bumped I-0100.

## Cause

Since kluster's S-0012 (1f6d935, 2026-12-13), the dex addon starts from its two localhost redirect URIs. It then adds whatever a cluster's `kluster.yaml` lists under `dex.redirect-uris`. This repository's `integration/kluster.yaml` has no `dex` block, so no `kluster up` registers acme's callback. The golden path logs in as Dex's default user, `admin@example.com`, so no `static-users` entry is needed.

## The fix

Add this block to `integration/kluster.yaml`:

```yaml
dex:
  redirect-uris:
    - https://acme.authstar.app/oauth2/dex/callback
```

Then run `kluster up` with that file against `authstar-integration`, so that Dex is installed again with the callback. That changes the shared cluster every story's namespace uses, so it is yours to run.

## Question

Recommended: I add the block to `integration/kluster.yaml` on S-0116's branch as a new task, with a line in `integration/README.md`. You run `kluster up` once from this worktree's file. I then deploy again and move S-0116 to review when the checks pass.

Alternatives:

- You fix it in a separate story, and S-0116 goes to review at its head with its checks still failing.
- You change the running cluster yourself and answer here. I then deploy again.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-15T22:36:24Z bytepunx
take recommendation

### 2026-12-15T22:37:00Z agent-S-0116
The block is in place. T-0483 is committed on S-0116's branch as `aa82fd7d`: `integration/kluster.yaml` now lists acme's callback under `dex.redirect-uris`, and `integration/README.md` says that only `kluster up` applies it.

Your step: run `kluster up` with that file against the shared cluster, so that Dex is installed again with the callback. For example:

```sh
kluster up --config /home/alex/git/bytepunx/authstar/.flai-cache/worktrees/S-0116/integration/kluster.yaml
```

Answer here once it has run. I will then deploy S-0116 again, wait for its checks, close out, and move it to review.

### 2026-12-15T23:12:45Z bytepunx
done

### 2026-12-15T23:17:32Z agent-S-0116
Resolved: kluster up applied the dex block; S-0116's deploy and checks passed at aa82fd7d, golden path's Dex login included. I-0100 closed.
