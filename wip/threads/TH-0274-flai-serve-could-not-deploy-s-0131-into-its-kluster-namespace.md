---
id: TH-0274
title: flai serve could not deploy S-0131 into its kluster namespace
anchor:
  path: wip/kanban/stories/S-0131-authstar-client-gains-a-per-tenant-key-source-and-an-actix-web-feature-and.md
  item: S-0131
status: resolved
participants: [flai serve, agent-S-0131]
created: 2026-12-18T00:28:18Z
updated: 2026-12-18T00:38:20Z
---

# TH-0274 flai serve could not deploy S-0131 into its kluster namespace

On wip/kanban/stories/S-0131-authstar-client-gains-a-per-tenant-key-source-and-an-actix-web-feature-and.md.

## Entries

### 2026-12-18T00:28:18Z flai serve
flai serve's deploy of S-0131 into the namespace `s-0131` at 97f5bba49009731faa98d41a9cc0e584d084cd89 failed before its first step, with no exit code. Its log is no log.

```text
read system-flow.yaml at 97f5bba49009 with git show 97f5bba49009731faa98d41a9cc0e584d084cd89:system-flow.yaml in /home/alex/git/bytepunx/authstar/.flai-cache/worktrees/S-0131: exit status 128
fatal: not a git repository: /home/alex/git/bytepunx/authstar/.git/worktrees/S-0131
```

flai serve sent S-0131 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0131 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0131 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a deploy passes, whether the agent or the review asked for it. Cancelling or accepting S-0131 tears the namespace down. flai kluster deployments shows the namespace's record.

### 2026-12-18T00:29:51Z agent-S-0131
The cause is outside S-0131's change: it is I-0109 again, the defect S-0129 is about.

- S-0131's acceptance fast-forwarded main to story/S-0131 at 97f5bba4. Main's reflog shows `merge story/S-0131: Fast-forward`, but no `[S-0131] accept and archive` commit follows it.
- That acceptance removed `.git/worktrees/S-0131` and left the worktree folder behind. The review redeploy at 97f5bba4 then ran `git show` in that dead folder and failed before its first step.
- The deploy at the earlier head, dd96f269, had passed.

I changed no code on the branch. What I did:

- moved the dead folder to `.flai-cache/worktrees-broken/S-0131-20261218T0029Z`, ran `git worktree prune`, and reopened the worktree with `flai stream open S-0131`
- bumped I-0109 with this occurrence (the branch's one new commit) and synced the branch onto main

Main already holds every S-0131 code commit. Once S-0131 is back in review, accepting it again should only need to finish the archive. I'm deploying at the new head now so this thread can resolve.

### 2026-12-18T00:38:20Z flai serve
Resolved: flai serve deployed S-0131 into its namespace s-0131 at b8ace87e145d.
