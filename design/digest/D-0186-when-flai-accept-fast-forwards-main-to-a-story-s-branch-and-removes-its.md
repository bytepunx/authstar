---
id: D-0186
title: "When flai accept fast-forwards main to a story's branch and removes its worktree but stops before its accept commit, the rebase job's sync runs in the leftover folder against main and sends the story back: remove the folder, then flai stream open and flai stream sync (I-0109)"
kind: cause
sources: [I-0109, S-0108, TH-0252, S-0131, TH-0274, S-0141, TH-0280, TH-0281]
topics: [workflow, review, kluster, all]
paths: []
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0186 When flai accept fast-forwards main to a story's branch and removes its worktree but stops before its accept commit, the rebase job's sync runs in the leftover folder against main and sends the story back: remove the folder, then flai stream open and flai stream sync (I-0109)

S-0108's acceptance fast-forwarded main to its branch, `merge story/S-0108: Fast-forward` to 09d96d03, and wrote no `accept and archive` commit after it. git's worktree list no longer had `.flai-cache/worktrees/S-0108`, but the folder was still there, holding only flai's component-props cache. flai serve's rebase-and-resolve job then ran `flai stream sync S-0108` in that folder. With no `.git` file there, git resolved the main checkout. The sync stopped on main's uncommitted `wip/` and `design/digest/` paths, and flai sent the story back on TH-0252: "stopped on no path in conflict, as when the worktree has uncommitted changes or git failed".

S-0108's narrative records: "the send-back's cause was not the branch but flai's acceptance (I-0109)". Its fix, from I-0109: "rm -rf the leftover folder, as flai stream open asks, then flai stream open S-0108 and flai stream sync S-0108, which fast-forwarded the branch to main." The story's code was already on main. Its branch's only change against main was then I-0109's record. It went back to review, and the operator accepted it.

S-0131 met it again on 2026-12-18, this time as a kluster deploy failure. Its acceptance fast-forwarded main to `story/S-0131` at 97f5bba4 with no accept commit after it, and removed `.git/worktrees/S-0131`. flai serve's review redeploy then failed before its first step, on TH-0274: "fatal: not a git repository: /home/alex/git/bytepunx/authstar/.git/worktrees/S-0131". Its agent, on TH-0274: "moved the dead folder to `.flai-cache/worktrees-broken/S-0131-20261218T0029Z`, ran `git worktree prune`, and reopened the worktree with `flai stream open S-0131`", then bumped I-0109 and synced. Its narrative's Decisions: the folder "was moved aside ... rather than deleted ... no code changed." A deploy at the new head passed, TH-0274 resolved, and the operator accepted S-0131 at 00:54Z.

So when a send-back says the worktree has uncommitted changes, or a deploy says the worktree is not a git repository, check whether the story's worktree is still a git worktree before changing the branch. Moving the dead folder aside, rather than deleting it, keeps it for inspection. S-0129 remediates I-0109.

S-0141 met it twice on 2026-12-18, and flai serve's log gave the cause. Each acceptance fast-forwarded main to `story/S-0141`, then stopped at `git worktree remove .flai-cache/worktrees/S-0141` with "Directory not empty" (serve.log, accept.run). Each time the folder left behind held only `.flai-cache/component-props` (steward and web) and `component-props-kept`, which flai wrote into the worktree. Each time the rebase job's sync ran in that folder against main and sent the story back, on TH-0280 and TH-0281.

Its agent settled TH-0280 as S-0131's did: "moved the leftover folder to .flai-cache/worktrees-broken/, ran git worktree prune, flai stream open S-0141, and flai stream sync S-0141. Bumped I-0109. Left the main checkout's uncommitted wip alone, since it is not S-0141's." For TH-0281 it added a mitigation: "no npm install in the reopened worktree. Its close-out selects only the markdown tier, since the branch differs from main by one issue file." The operator accepted S-0141 at 21:14Z.

So after reopening a worktree whose code is already on main, install nothing in it unless its close-out's tiers need it, and record the instance on I-0109.

Source: I-0109 (`design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md`); TH-0252; S-0108 (`wip/archive/agents/S-0108.md` § Decisions); TH-0274; S-0131 (`wip/archive/agents/S-0131.md` § Decisions); TH-0280; TH-0281; S-0141 (`wip/archive/agents/S-0141.md` § Decisions).
