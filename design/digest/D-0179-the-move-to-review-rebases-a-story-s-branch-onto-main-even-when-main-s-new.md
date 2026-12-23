---
id: D-0179
title: "The move to review rebases a story's branch onto main even when main's new commit changes only wip/, so a namespace checked at the old head is redeployed in place and fails on I-0092: sync before a fresh deploy, and move to review only while the branch holds main"
kind: cause
sources: [I-0104, S-0116, TH-0233, TH-0231, S-0123, S-0100, S-0117, TH-0243, S-0102, TH-0246, S-0105, TH-0253, S-0127, S-0109, TH-0271, S-0122, I-0092, S-0112, TH-0273]
topics: [kluster, workflow, review, integration, testing, all]
paths: [integration/scripts/scenario-golden-path.sh, integration/scripts/lib-admin-grants.sh, design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: [S-0123, S-0127, TH-0244, TH-0297]
---

# D-0179 The move to review rebases a story's branch onto main even when main's new commit changes only wip/, so a namespace checked at the old head is redeployed in place and fails on I-0092: sync before a fresh deploy, and move to review only while the branch holds main

**Since S-0122 (accepted 2026-12-17), a redeploy in place no longer fails on I-0092** (D-0159). S-0122 stopped the deploy's chart hook from overwriting acme's identity-hash key, and an in-place redeploy at the same head then passed 34/0 on `s-0122`. So the teardown-before-review workaround below is no longer needed: when the move to review rebases the branch, the review's redeploy in place is expected to pass. The rebase over a wip-only main commit still costs a redeploy, which I-0104 and S-0123 track. The history below records what stories did while I-0092 stood.

S-0112 confirmed it on 2026-12-17. After TH-0273, its branch was synced onto main, where S-0122 had closed I-0092, and `s-0112` was redeployed in place at the new head rather than torn down. Its narrative's Decisions: "Deployed in place at the new head instead of tearing down, because I-0092 is fixed. The second run passed." Its deploy passed at `676786c3`, and the operator accepted S-0112 on 2026-12-18.

S-0116's agent tore `s-0116` down and deployed it fresh at `4b1215a3`. Its deploy and checks passed there, and the close-out passed at the same commit. Main's only commit beyond the branch was `375f65ca`, which changed `wip/agents/index.md` alone. The agent moved S-0116 to review at 00:19:03Z on 2026-12-16. Seven seconds later the branch was rebased onto `375f65ca`, giving head `75c94781`.

The deploy no longer counted as at the head, so the review redeployed `s-0116` in place. That was the namespace's second golden-path run, which I-0092 breaks (D-0159): billing settings 403, plan 401, analytics 403. The agent recorded it on TH-0233 and as I-0104: "A wip-only commit on main changes nothing a deploy builds, yet costs a redeploy, and with I-0092 open a failed review and another teardown."

Its workaround, from TH-0233 and its narrative's Decisions, until S-0122 (I-0092) or S-0123 (I-0104) lands:

1. Tear the namespace down.
2. Sync, so that the branch already holds main.
3. Deploy fresh, and move to review only if main has not moved since.

The same reasoning kept it from syncing earlier, after TH-0231: "a rebase would move the head off the deployed commit, making the review redeploy in place and hit I-0092 again." The fresh deploy at `949d2995` passed its checks, the review held, and the operator accepted S-0116.

S-0100 followed the workaround on 2026-12-16. Its narrative's Decisions: "Synced onto main after S-0099 and S-0116, and tore s-0100 down for a fresh deploy at the new head rather than let review rerun the golden path in place (D-0159, I-0092, I-0104)." The fresh deploy and checks passed at 49ae362, it moved to review at once, and the operator accepted it at that head.

S-0102 shows why step 1 cannot be skipped. Its deploy and checks passed on `s-0102` at `b5fb712`, 27 checks with no failures. It then synced onto main after S-0104's acceptance, to `61e3130`, which changed only `wip/`, `design/issues/`, and `design/digest/`. Its narrative's Decisions: "s-0102 was not redeployed at 61e3130: since the passing deploy and checks at b5fb712, only wip/, design/issues/ and design/digest/ changed ... and an in-place redeploy's second golden-path run fails on I-0092." But flai serve counts a deploy only at the branch's head, whatever changed. So the review redeployed `s-0102` in place anyway. That second run made 0 admin grants and failed billing, the plan, and analytics, and flai serve sent the story back (TH-0246). The agent tore the namespace down and deployed fresh at the head, and those checks passed at `2ee00384`. So after any sync that moves the head off the deployed commit, tear down and deploy fresh before review. Leaving the namespace alone does not work: the review redeploys it in place.

The workaround does not cover main moving while the story is already in review. S-0117 passed its checks on a fresh namespace at `ac560c4b`, 35 of 35. Then S-0104 was accepted, the review rebased S-0117's branch to `6ade6636`, and `s-0117` was redeployed in place; that second golden-path run failed on I-0092 and flai serve sent the story back (TH-0243). Its agent: "While I-0092 stands, S-0117 can be sent back each time main moves while it is in review, so it can loop." It tore the namespace down, deployed fresh at the new head, moved back to review, and told the operator that accepting soon after the checks pass avoids another round, and that `flai accept S-0117 --without-kluster` is the way out D-0057 names, which only the operator can take. The operator accepted S-0117 at `bef93a37`.

S-0105 met it on TH-0253 on 2026-12-16. `s-0105` had passed the golden path 35/0 on a fresh deploy at `c9751b7`. The move to review rebased the branch over a wip-only main commit to `5b46023`, the review redeployed in place, and the second run failed on I-0092. Its agent on TH-0253: "S-0105's code is unchanged between the two heads." It bumped I-0104 and I-0092 before tearing `s-0105` down and deploying fresh, "so no commit follows the passing checks"; those checks passed at `35d05e7`.

S-0127 kept the workaround through its move to review on 2026-12-16. Its fresh deploy's checks passed at `5f3f5d77` (TH-0265, D-0159). It then synced onto main, to `1eea18a5`, and tore `s-0127` down once more before moving to review. Its narrative's Decisions: "A redeploy in place would be the namespace's second golden-path run and would fail on I-0092 (D-0159, D-0179); from an empty namespace, the review's deploy is a first run." So when a sync moves the head after the checks pass, leave the namespace empty: review's deploy is then a first golden-path run.

S-0109 met it on TH-0271 on 2026-12-17. `s-0109` had passed the golden path 26 of 26 at `d515132`. The review redeployed it in place at `4f8838e`, and that second run failed billing (403, then 401 choosing the plan) and analytics (403 `missing required permission: analytics:read`). Its agent on TH-0271: "S-0109 changes only haberdasher's version, three queue specs, a comment, and docs. No change to the branch's code." It tore `s-0109` down and deployed fresh at `4ad2d0e`, and those checks passed.

S-0109 also shows when not to bump I-0104. While the story was in review, its narrative's Decisions: "Left I-0104 un-bumped for this occurrence: issue_bump with commit would add a commit to a branch in review, which redeploys s-0109 in place and fails the same way again." So while a story is in review, record the occurrence in its narrative, not with a commit on its branch. Once flai serve has sent it back, bump the issue before the teardown and fresh deploy, as S-0105 and S-0109 did, so that no commit follows the passing checks.

Source: I-0104, TH-0233, TH-0231, S-0116 (`wip/archive/agents/S-0116.md` § Decisions), S-0123, S-0100 (`wip/archive/agents/S-0100.md` § Decisions), S-0102 (`wip/archive/agents/S-0102.md` § Decisions), TH-0246, TH-0243, S-0117 (`wip/archive/agents/S-0117.md` § Decisions), S-0105 (`wip/archive/agents/S-0105.md` § Decisions), TH-0253, S-0127 (`wip/archive/agents/S-0127.md` § Decisions), S-0109 (`wip/archive/agents/S-0109.md` § Decisions), TH-0271, S-0112 (`wip/archive/agents/S-0112.md` § Decisions), TH-0273.
