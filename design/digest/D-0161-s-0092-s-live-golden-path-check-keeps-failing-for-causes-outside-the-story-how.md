---
id: D-0161
title: "S-0092's live golden-path check keeps failing for causes outside the story: how should it reach acceptance: A"
kind: answer
sources: [TH-0187]
topics: [kluster, workflow, testing, integration, shell, authstar-client, rust, code, all]
paths: [scripts/check-kluster-namespace-room.sh, scripts/check-kluster-namespace-room.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, integration/README.md, design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/I-0082-clients-rust-cargo-lock-still-pins-signet-client-0-6-0-after-s-0083-moved.md, design/issues/summary.md, clients/rust/Cargo.lock, design/issues/I-0083-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md, design/issues/I-0087-a-story-sent-back-from-review-to-in-progress-counts-against-kluster-agent.md, design/issues/I-0088-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0161 S-0092's live golden-path check keeps failing for causes outside the story: how should it reach acceptance: A

The operator, bytepunx, answered TH-0187 at 2026-12-08T02:47:20Z.

What was asked:

```text
S-0092's close-out passed at 9f423811. The live golden path keeps failing on faults outside the story, which changes only scripts, docs, and a lockfile.
```

The answer:

```text
A
```

Source: TH-0187.
