---
id: D-0072
title: "With both kluster agent namespaces held by other stories, a story's deploy waits without bound, since review frees none: close a fix on its dry-run test and leave the live report to the review deploy and the acceptance teardown"
kind: decision
sources: [S-0028, T-0167, I-0024, S-0031, S-0010, TH-0043, S-0052, T-0228, S-0037, T-0204, S-0032, S-0048, S-0043, S-0063, T-0269, S-0106, T-0457, S-0113, S-0115]
topics: [kluster, integration, testing, workflow]
paths: [scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-deploy.sh, scripts/kluster-deploy.test.sh, integration/README.md, integration/scripts/scenario-golden-path.sh]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: [S-0012, S-0037, S-0043, S-0048, S-0052, S-0112, S-0115, S-0116, T-0081, T-0228, T-0406, T-0464, TH-0164, TH-0218]
---

# D-0072 With both kluster agent namespaces held by other stories, a story's deploy waits without bound, since review frees none: close a fix on its dry-run test and leave the live report to the review deploy and the acceptance teardown

The kluster harness has two agent namespace slots, and a story in review keeps its namespace (D-0061 met the same limit). S-0028's T-0167 asked for a live deploy with the MCP tool `kluster_deploy` to show its teardown fix (I-0024), and was refused three times: S-0027 and S-0030 held both namespaces, and neither would free one before its acceptance.

S-0028's narrative records under Decisions: "T-0167 closed I-0024 on the dry-run test, without the live teardown. kluster_deploy was refused three times because S-0027 and S-0030 held both agent namespaces, and review frees none, so the wait had no bound. The review's deploy and the acceptance teardown write the live report."

So a story whose fix needs a namespace for live proof, while two other stories hold both, can close its issue on a test that reproduces the fault without a cluster, here `scripts/kluster-teardown.test.sh`. The deploy flai serve runs in review, and the teardown at acceptance, then give the live evidence. The operator accepted S-0028 this way on 2026-11-27.

S-0031 did the same. Its narrative records: "No kluster deploy before review: kluster_deploy refused because the two agent namespaces are held by S-0027 and S-0030. Both criteria were verified without a cluster, and the story-namespace push was shown byte-identical in dry run before and after T-0155; the review's deploy can check it live." The operator accepted S-0031 on 2026-11-27.

S-0010 did the same for a live criterion, not only an issue's fix. On TH-0043 the operator told it to tick criterion 3 "once the golden path passes on s-0010". `kluster_deploy` then refused s-0010 a namespace, and S-0010's narrative records: "Moved to review with criterion 3 unticked, as kluster_deploy's refusal directs: S-0007 and S-0030 held both agent namespaces, and the review's deploy checks it." Its agent said so on TH-0043, with the reason in the story's Notes. The operator accepted S-0010 on 2026-11-28. This differs from D-0049, where the criterion waited on another story's fix rather than on a free namespace.

S-0052 did the same for its live criterion. Its narrative records: "T-0228 closed without the live kluster run, and criterion 2 is left unticked with the reason in S-0052's Notes. kluster_deploy refused a namespace because S-0032 and S-0037 hold both agent namespaces, and review frees neither. This follows D-0072 (S-0028, S-0031, S-0010)." Its keep fix was proven by `keep/spec/behavior/signet-stripe-config-store.spec.ts`, which pins the path, without a cluster (D-0084). The operator accepted S-0052 on 2026-11-28.

S-0037 had a namespace, and its T-0204 passed the deploy and golden path live on s-0037 at 43f0372. Its redeploy at the branch's head then queued behind other jobs. Its narrative records: "Moved to review without the head redeploy. Job S-0037-deploy-20261128T043328Z sat two jobs back in the kluster queue for over ten minutes. The head differs from the verified 43f0372 only by a clean rebase onto other stories' accepted work, and the close-out passed at head. The review deploy gives the live check at head (D-0072)." The review deploy passed at head, and the operator accepted S-0037 on 2026-11-28. So a live proof at an earlier commit, with only a clean rebase since, lets the story go to review without waiting on a queued redeploy. Acceptance still needs the checks passed at head (D-0057).

S-0032 did the same after a sync. Its narrative records: "Did not redeploy at 4f4067b: the sync after the head deploy at 8ea5469 brought in only S-0046's accepted changes, and S-0032's own code is unchanged; flai serve deploys and checks the namespace at the head on review." The operator accepted S-0032 on 2026-11-28. S-0048 also moved to review without a kluster deploy, "as D-0072 directs: kluster_deploy refused because S-0032 and S-0037 hold both agent namespaces; both criteria were verified without a cluster." Its review deploy then failed on I-0046, outside the story (D-0073).

S-0043 did the same for its golden-path trap fix (I-0032). Its narrative records: "Closed without a live kluster run, as D-0072 sets out: kluster_deploy refused s-0043 because S-0032, S-0046, and S-0048 hold the agent namespaces. The review's deploy checks the passing path." The trap was proven against a closed port without a cluster, by `scripts/harness-config.test.mjs`. The operator accepted S-0043 on 2026-11-28.

S-0063 did the same for its keep fix (I-0050, D-0096), though its T-0269 had planned the live run. Its narrative records: "Closed I-0050 without the kluster run T-0269 planned: kluster_deploy refused three times, both agent namespaces held by other stories, one of them blocked on the operator. The behavior spec reproduces I-0050; golden-path step 4c against a real signetd is left to the review's deploy, as the refusal itself directs (story Notes)." The operator accepted S-0063 on 2026-11-28. So a planned live-run task gives way to the review deploy the same way.

S-0106 did the same for I-0084, after its T-0457 had planned the live run. Its narrative records: "T-0457's Done when now allows the golden-path run to fall to the review's deploy when no namespace is free: kluster_deploy was refused (two agent namespaces held by S-0099 and S-0100), and the refusal says to leave the live check to the review. I-0084 is closed on the reproducing specs." The review's checks passed at dc7ed6f after a redeploy (TH-0210), and the operator accepted S-0106 on 2026-12-09.

S-0113 did the same for I-0093, and adds a warning on teardown. Its T-0460 measured the cause locally because "kluster_deploy refused a namespace (S-0099 and S-0100 hold both)". Its narrative then records: "Tore down s-0113 to get a fresh first run past I-0092. An in-progress story cannot redeploy while S-0099 and S-0100 hold both agent namespaces, so the slot was lost; the review's deploy makes a fresh namespace." So a story in progress that has a namespace keeps it until review while other stories hold both agent namespaces: tearing it down gives it up, and the story's next deploy is refused. The operator approved its live criterion on the runs it had (TH-0215, D-0173) and accepted S-0113 on 2026-12-09.

S-0115 went to review without a pre-review deploy by choice, not because `kluster_deploy` refused it. Its narrative records: "No kluster deploy before review: the change only adds reads before the deploy's first cluster step, and the fake-kubectl test reproduces the half-made kluster without a cluster. The review deploy checks the passing path live (D-0072)." Its fix was proven by `scripts/kluster-deploy.test.sh`, which runs the deploy against fake `kubectl` and `helm`. Its narrative's Current state then records the kluster deploy and the namespace checks passed on s-0115 at 6a8651b, and the operator accepted S-0115 on 2026-12-16. So a deploy-script change that only adds reads before the deploy's first cluster step, with a test that reproduces the fault without a cluster, may also leave the live check to the review deploy.

Source: S-0028, T-0167, I-0024, S-0031, S-0010, TH-0043, S-0052, T-0228, S-0037, T-0204, S-0032, S-0048, S-0043, S-0063, T-0269, S-0106, T-0457, S-0113, S-0115 (`wip/archive/agents/S-0115.md` § Decisions).
