---
id: D-0072
title: "With both kluster agent namespaces held by other stories, a story's deploy waits without bound, since review frees none: close a fix on its dry-run test and leave the live report to the review deploy and the acceptance teardown"
kind: decision
sources: [S-0028, T-0167, I-0024, S-0031]
topics: [kluster, integration, testing, workflow]
paths: [scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, integration/README.md]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0072 With both kluster agent namespaces held by other stories, a story's deploy waits without bound, since review frees none: close a fix on its dry-run test and leave the live report to the review deploy and the acceptance teardown

The kluster harness has two agent namespace slots, and a story in review keeps its namespace (D-0061 met the same limit). S-0028's T-0167 asked for a live deploy with the MCP tool `kluster_deploy` to show its teardown fix (I-0024), and was refused three times: S-0027 and S-0030 held both namespaces, and neither would free one before its acceptance.

S-0028's narrative records under Decisions: "T-0167 closed I-0024 on the dry-run test, without the live teardown. kluster_deploy was refused three times because S-0027 and S-0030 held both agent namespaces, and review frees none, so the wait had no bound. The review's deploy and the acceptance teardown write the live report."

So a story whose fix needs a namespace for live proof, while two other stories hold both, can close its issue on a test that reproduces the fault without a cluster, here `scripts/kluster-teardown.test.sh`. The deploy flai serve runs in review, and the teardown at acceptance, then give the live evidence. The operator accepted S-0028 this way on 2026-11-27.

S-0031 did the same. Its narrative records: "No kluster deploy before review: kluster_deploy refused because the two agent namespaces are held by S-0027 and S-0030. Both criteria were verified without a cluster, and the story-namespace push was shown byte-identical in dry run before and after T-0155; the review's deploy can check it live." The operator accepted S-0031 on 2026-11-27.

Source: S-0028, T-0167, I-0024, S-0031.
