---
id: D-0057
title: With the kluster host action on, a story is accepted only once its namespace was deployed and its checks passed at its branch head, even when it changes no service code
kind: decision
sources: [S-0024, TH-0074, TH-0063, S-0022, TH-0064, S-0059, S-0061, S-0086, S-0087, S-0097, TH-0184, S-0093, TH-0185, S-0096, TH-0194, S-0116, TH-0231, TH-0233, S-0103, S-0127, TH-0265, S-0130, S-0121, S-0125, S-0131, TH-0274, S-0132, S-0139, S-0140, S-0142, S-0141, S-0143, S-0134, S-0145]
topics: [kluster, workflow, review, all]
paths: [system-flow.yaml, integration/scripts/scenario-golden-path.sh]
date: 2026-11-15
status: active
absorbed_by: ""
asked_again: []
cited: [S-0092, S-0095, S-0103, S-0117, S-0129, TH-0218, TH-0243, TH-0256]
---

# D-0057 With the kluster host action on, a story is accepted only once its namespace was deployed and its checks passed at its branch head, even when it changes no service code

S-0024 changed no service code or harness file, only template convention and role files, the manifest, the lock, and issues. Its agent moved it to review without a deploy, recording under Decisions: "nothing in namespace s-0024 would show the fix ... The close-out's kluster step passed with the advisory note that no deploy is recorded."

That advisory did not carry it through acceptance. When the operator asked for the acceptance, flai sent the story back on TH-0074: "the kluster host action is on, so S-0024 is accepted only once its namespace was deployed at its head and, while the checks host action is on, the checks run against it passed there." flai names three ways through: wait for flai serve to deploy and check it, deploy it with `flai kluster deploy S-nnnn` on the host, or the operator accepts it with `flai accept S-nnnn --without-kluster`. The last is the operator's alone.

S-0024's agent redeployed rather than ask for `--without-kluster`. Its first deploy at 05535bd failed the golden path on the restart-lock hang (D-0052); the redeploy at 738ae9f passed deploy and checks, and the close-out then passed every step, kluster included.

S-0022, which changed only the test tier, CI, and web's Playwright config, met the same rule. Its narrative's Decisions: "Did not deploy namespace s-0022: S-0022 changes the test tier, CI and web's Playwright config, none of which the cluster runs". flai serve deployed and checked it in review all the same, and its failing checks sent it back each time (TH-0064). It reached acceptance only after a fresh deploy passed its checks on 2026-11-18 (D-0056).

S-0059 (accepted 2026-11-28) went the same way. Its narrative's Decisions: "No kluster deploy for S-0059: its criteria are documentation, verified by reading, and its one code change is a portcullis integration test the close-out's portcullis tier ran; the deployed system is unchanged." flai serve deployed namespace `s-0059` in review and its checks passed at the branch head, b082457, at 2026-11-28T23:46:45Z, a minute before the operator accepted it.

So a story whose change cannot show in its namespace still needs a passing deploy and checks at its head before acceptance, or the operator's explicit `--without-kluster`. An agent may leave the deploy to flai serve's review deploy, at the cost of a send-back when those checks fail. The operator gave `--without-kluster` for S-0014 on TH-0063, whose golden path failed every run in tower's restart window (D-0056).

The operator, bytepunx, answered TH-0063 again at 2026-11-15T19:50:38Z.

The answer:

```text
1
```

S-0061 (accepted 2026-11-29) met the rule at the close-out: its sync rebased the branch onto main, so the head moved past the commit its namespace was checked at. Its narrative's Decisions: "Redeployed at the head 3e43283 after the close-out's sync rebased the branch, so the namespace's deploy and checks are at the commit under review." So redeploy after any close-out that moves the head, before review.

S-0086 (accepted 2026-12-07) went the same way. Its narrative's Decisions: "No kluster deploy: the change is one behavior spec and an issue close, with nothing deployed. The close-out's kluster step passed with only a note." flai serve's review deploy checked it all the same: its first checks failed on keep's pg crash (TH-0169, D-0150) and sent it back, and the redeploy at de9e452 passed before the operator accepted it.

S-0087 (accepted 2026-12-07) left the deploy to review for the same reason, and for the scarce agent namespaces. Its narrative's Decisions: "Did not deploy S-0087 to its kluster namespace before review: the branch changes only herald's spec files, TESTING.md and issue files, so no deployed image changes. A deploy would hold one of the scarce agent namespaces (I-0049) without checking anything either criterion depends on." flai serve deployed `s-0087` at 3676d10 and its checks passed at 2026-12-07T19:58Z, before the operator accepted it at 20:01Z.

S-0097 (accepted 2026-12-08) did the same. Its narrative's Decisions: "No kluster deploy of s-0097 before review: the branch changes only tower/spec/behavior/slow-request-log.spec.ts, which no image runs, so a deploy verifies no criterion and would hold a namespace S-0092 notes is scarce." flai serve's review deploy checked it all the same. Its checks failed twice for causes outside the story, keep's Stripe key probe (D-0158) and then I-0083 on a rerun in place (D-0159), which sent it back on TH-0184. A fresh deploy at c6fb1eb passed before the operator accepted it.

S-0093 (accepted 2026-12-08) did the same: "No kluster deploy of s-0093: the story changes only test scripts, the manifest's tier paths, docs, and an issue, none of which is built or deployed". flai serve's review deploy checked it all the same; its checks failed on I-0083 (D-0159), and the operator sent it back on TH-0185 with "Failing checks in the deploy". It reached acceptance only after a fresh deploy and checks passed at its rebased head, 7ea38c4.

S-0096 (accepted 2026-12-08) did the same: "Did not deploy to kluster before review: S-0096 changes no image or runtime code, only scripts/ and the pretest of web's and steward's npm test, which the close-out's tiers ran." The operator sent it back on TH-0194 because its checks would not run at all, refused for a host-wide checks list (I-0091, D-0164). Once its agent had moved that list, its namespace's third golden-path run failed on I-0083 (D-0159), and the checks on a fresh deploy failed once on a DNS lookup of api.stripe.com (D-0167). A rerun at 5a7fe3f passed at 2026-12-08T23:02:48Z, before the operator accepted it.

S-0116 (accepted 2026-12-16) did the same at first. Its narrative's Decisions: "No kluster deploy of s-0116: the diff changes only a test file's lint attributes and two documents, nothing that ships in an image, so a deploy would verify no criterion and would hold a scarce agent namespace (D-0072)." Its namespace was deployed and checked all the same. The golden path failed at Dex's login (TH-0224, D-0175) and then twice on I-0092 after redeploys in place (TH-0231, TH-0233, D-0159). The operator accepted it only after a fresh deploy's checks passed at its head, 949d2995.

S-0103 (accepted 2026-12-16) did the same, citing this entry and S-0087's precedent. Its narrative's Decisions: "No kluster deploy of s-0103 before review ... the branch changes only herald's integration spec, TESTING.md, and I-0080's files, none of which an image runs, and a deploy would hold a scarce agent namespace (I-0049) without checking either criterion." flai serve's review deploy at 0594396 passed, and its checks passed at 2026-12-16T02:20Z, three minutes before the operator accepted it.

S-0127 (accepted 2026-12-16) did the same. Its narrative's Decisions: "No kluster deploy: the story changes client libraries, a script, docs, and CI, none of which the namespace runs, and no criterion depends on it." flai serve's review checks ran against `s-0127` all the same. They failed on I-0092 (D-0159) and sent the story back on TH-0265. A fresh deploy's checks then passed at `5f3f5d77`.

S-0130 (accepted 2026-12-17) did the same. Its narrative's Decisions: "Did not deploy kluster namespace s-0130: the story changes only npm client libraries, which no deployed service uses, so a deploy and its golden-path checks verify none of its criteria. The close-out's kluster step passed without it." flai serve deployed `s-0130` in review at `b8c620c` and its checks passed at 2026-12-16T09:32Z, before the operator accepted it.

S-0121 (accepted 2026-12-17) did the same. Its narrative's Decisions: "Did not deploy namespace s-0121. The story changes only system-flow template files: conventions, role files, the close-out script, and the manifest's template block. It changes no service code ... The close-out's kluster step passed and only advised that the namespace was not deployed." flai serve deployed `s-0121` in review at `399599e3` and its checks passed there at 2026-12-17T13:32Z, before the operator accepted it at 20:30Z.

S-0125 (accepted 2026-12-17) did the same. Its narrative's Decisions: "No kluster deploy: the change is a behaviour-tier spec only, and nothing in the namespace exercises it; the move to review only warns on an undeployed namespace." flai serve deployed `s-0125` in review at `1b4ac4c`, and the deploy and its checks passed at 2026-12-17T20:55Z, before the operator accepted it at 21:02Z.

S-0131 (accepted 2026-12-18) did the same. Its narrative's Decisions: "The kluster namespace is not deployed: the crate is a library no service of the chart runs, and its criteria are proven by its own tests and the dry run." flai serve's review deploy passed at an earlier head, then failed at 97f5bba4 on I-0109 (TH-0274, D-0186). Once its agent had reopened the worktree, a deploy at the new head, `b8ace87`, passed at 2026-12-18T00:41Z, before the operator accepted it at 00:54Z.

S-0132 (accepted 2026-12-18) did the same. Its narrative's Decisions: "No kluster deploy: the module is a client library that no deployed service uses, so no criterion needs the running system." flai serve deployed `s-0132` in review at `6f37274`, and that deploy passed at 2026-12-18T00:56:44Z. The close-out's sync then rebased the branch to `22549d2f`, and its kluster step noted that the namespace was not deployed at that head, as S-0061's case above warns. The operator accepted it at 17:23Z.

S-0139 (accepted 2026-12-18) did the same. Its narrative's Decisions: "No kluster deploy for S-0139: it changes only the TypeScript client libraries and docs, which no service in the namespace runs, and neither criterion needs the running system; the close-out records not deploying as no failure." flai serve deployed `s-0139` in review at `c359577` all the same. The deploy passed at 2026-12-18T18:39:55Z, its checks passed, and the operator accepted it at 19:36Z.

S-0140 (accepted 2026-12-18) did the same. Its narrative's Decisions: "No kluster deploy of s-0140: the diff changes only design/issues markdown, and no criterion needs the running system; the move to review only warns of it." flai serve deployed `s-0140` in review at `19ee0a4` all the same. The deploy and its checks passed at 2026-12-18T19:44:56Z, and the operator accepted it at 19:51:36Z.

S-0142 (accepted 2026-12-18) did the same. Its narrative's Decisions: "No kluster deploy: the story changes only tower's behavior spec and an issue file, nothing the deployed image runs, and neither criterion needs the running system." flai serve deployed `s-0142` in review at `ebc62d8`, and that deploy passed at 2026-12-18T20:33:20Z. A rebase then moved the branch to `21c338c`, and that close-out's kluster step noted the namespace was not deployed at the new head, as in S-0132's case. The operator accepted it at 20:46:08Z.

S-0141 (accepted 2026-12-18) did the same. Its narrative's Decisions: "No kluster deploy: S-0141 changes only scripts, .gitattributes, and docs, nothing deployed." flai serve deployed `s-0141` in review at `3649c538` all the same, and the deploy and its checks passed at 2026-12-18T20:50Z. A send-back on I-0109 (D-0186) then rebased the branch to `cec017bd`, past the checked commit, and the operator accepted it at 21:14Z.

S-0143 (accepted 2026-12-18) did the same. Its narrative's Decisions: "No kluster deploy for S-0143: it changes only steward's e2e specs, Playwright config, and docs, none of which ship in steward's image, and neither criterion needs the running system." flai serve deployed `s-0143` in review at `b936a21` all the same. The deploy passed at 2026-12-18T21:18:50Z, its checks passed, and the operator accepted it at 21:21:52Z.

S-0134 (accepted 2026-12-22) did the same. Its narrative's Decisions: "Kluster namespace not deployed: S-0134 adds client libraries and changes no service, chart, or harness the namespace runs, so a deploy would verify nothing this story changes; the close-out's kluster step passes without one." flai serve deployed `s-0134` in review at `4734a9b` all the same. The deploy passed at 2026-12-22T10:15:53Z, and the operator accepted it at 10:17:34Z.

S-0145 (accepted 2026-12-23) did the same. Its narrative's Decisions: "No kluster deploy: the story changes no service or chart, only the client crate's formatting, a test script, and docs, so the running system cannot verify either criterion. Not deploying is no close-out failure." flai serve deployed `s-0145` in validate at `5dfd1ca` all the same. The deploy passed at 2026-12-23T03:42:36Z, its checks passed, and the operator accepted it at 03:44:31Z.

Source: S-0024, TH-0074, TH-0063, S-0022, TH-0064, S-0059 (`wip/archive/agents/S-0059.md` § Decisions), S-0061, S-0086 (`wip/archive/agents/S-0086.md` § Decisions), S-0087 (`wip/archive/agents/S-0087.md` § Decisions), S-0097 (`wip/archive/agents/S-0097.md` § Decisions), TH-0184, S-0093 (`wip/archive/agents/S-0093.md` § Decisions), TH-0185, S-0096 (`wip/archive/agents/S-0096.md` § Decisions), TH-0194, S-0116 (`wip/archive/agents/S-0116.md` § Decisions), TH-0231, TH-0233, S-0103 (`wip/archive/agents/S-0103.md` § Decisions), S-0127 (`wip/archive/agents/S-0127.md` § Decisions), TH-0265, S-0130 (`wip/archive/agents/S-0130.md` § Decisions), S-0121 (`wip/archive/agents/S-0121.md` § Decisions), S-0125 (`wip/archive/agents/S-0125.md` § Decisions), S-0131 (`wip/archive/agents/S-0131.md` § Decisions), S-0132 (`wip/archive/agents/S-0132.md` § Decisions), S-0139 (`wip/archive/agents/S-0139.md` § Decisions), S-0140 (`wip/archive/agents/S-0140.md` § Decisions), S-0142 (`wip/archive/agents/S-0142.md` § Decisions), S-0141 (`wip/archive/agents/S-0141.md` § Decisions), S-0143 (`wip/archive/agents/S-0143.md` § Decisions), S-0134 (`wip/archive/agents/S-0134.md` § Decisions), S-0145 (`wip/archive/agents/S-0145.md` § Decisions).
