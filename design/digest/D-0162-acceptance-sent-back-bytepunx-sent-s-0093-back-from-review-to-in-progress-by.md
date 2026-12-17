---
id: D-0162
title: "Acceptance sent back: bytepunx sent S-0093 back from review to in-progress by hand: teardown is completed"
kind: answer
sources: [TH-0185, S-0093, I-0086, S-0107, TH-0249]
topics: [testing, kluster, workflow, all]
paths: [scripts/test-bounded.sh, scripts/test-bounded.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md, design/issues/I-0058-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md, design/issues/summary.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0162 Acceptance sent back: bytepunx sent S-0093 back from review to in-progress by hand: teardown is completed

When `kluster_teardown` of a story sent back from review answers a stale checks job and nothing runs (I-0086), the story's agent cannot get a fresh namespace: it asks the operator on the send-back thread, and the operator runs `flai kluster teardown S-nnnn` on the host.

The operator, bytepunx, sent S-0093 back from review on TH-0185: "Failing checks in the deploy". The checks had failed on I-0083 (D-0159), so S-0093's agent chose to tear `s-0093` down and deploy fresh. It could not. Its entry on TH-0185: "Each `kluster_teardown` I ask for answers job S-0093-checks-20261207T232927Z, with \"started false\" and one job ahead, and nothing runs. `flai kluster deployments` lists no job for s-0093, and 3 of 2 story namespaces are live. I recorded this as I-0086." It recommended: "run `flai kluster teardown S-0093` on the host, then reply here", with accepting S-0093 without a passing namespace run as the alternative.

The operator answered at 2026-12-08T02:49:56Z:

```text
teardown is completed
```

S-0093's agent then deployed fresh, its checks passed at 7ea38c4, and the operator accepted it. Teardown is an agent's command for its own story only (TH-0188), so the agent asks rather than tears down another story's namespace. I-0086's fix belongs in flai: on 2026-12-16 it was closed as transferred to system-flow's I-0481, and S-0107 was cancelled (TH-0249, D-0107, D-0189). Until flai is fixed there, the operator still runs the teardown on the host.

Source: TH-0185, S-0093 (`wip/archive/agents/S-0093.md` § Decisions), I-0086, S-0107.
