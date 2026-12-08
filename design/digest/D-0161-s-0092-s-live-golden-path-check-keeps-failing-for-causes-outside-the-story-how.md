---
id: D-0161
title: "S-0092's live golden-path check keeps failing for causes outside the story: how should it reach acceptance: A"
kind: answer
sources: [TH-0187, S-0092]
topics: [kluster, workflow, testing, integration, shell, authstar-client, rust, code, all]
paths: [scripts/check-kluster-namespace-room.sh, scripts/check-kluster-namespace-room.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, integration/README.md, design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/I-0082-clients-rust-cargo-lock-still-pins-signet-client-0-6-0-after-s-0083-moved.md, design/issues/summary.md, clients/rust/Cargo.lock, design/issues/I-0083-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md, design/issues/I-0087-a-story-sent-back-from-review-to-in-progress-counts-against-kluster-agent.md, design/issues/I-0088-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0161 S-0092's live golden-path check keeps failing for causes outside the story: how should it reach acceptance: A

When a story that changes no service keeps failing its live golden path on causes outside it, and a fresh namespace cannot be had, the operator chose to accept it on its close-out and its earlier passing fresh runs, with the live criterion judged by the operator, rather than have it wait for a namespace.

S-0092 changes only scripts, docs, and a lockfile. Its close-out passed at 9f423811. Its fresh runs passed twice and failed on I-0079 and I-0088; its in-place reruns failed on I-0083 (D-0159). Its agent named the loop on TH-0187: "A redeploy in place always fails now (I-0083). A fresh deploy needs a free namespace, and 4 stories are in progress against 2 namespaces (I-0087). Moving S-0092 to review again makes flai serve redeploy in place, which fails and sends it back." The options:

- "**A (recommended).** Accept S-0092 on its close-out and the two passing fresh runs, with criterion 1 judged by you against I-0087. Make stories from I-0083 and I-0087; S-0101 covers I-0079."
- "**B.** I wait until a namespace is free and S-0101 (I-0079) is accepted, then tear down and deploy fresh at the head, and move to review only once that passes."
- "**C.** You free a namespace now, by accepting or cancelling another story or with flai serve, and I tear down and deploy fresh at once."

The operator, bytepunx, answered at 2026-12-08T02:47:20Z:

```text
A
```

This is the operator's exception to D-0057, which needs a passing deploy and checks at the head or the operator's own `--without-kluster`. Contrast D-0160: for S-0101, a fix whose criterion is the live check, the operator chose to get the live proof first.

D-0056 is the earlier case: the operator accepted S-0014 without a passing golden path when its failures were in tower and the harness on main.

Source: TH-0187, S-0092.
