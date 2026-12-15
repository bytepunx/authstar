---
id: D-0176
title: "flai serve's checks against S-0099's kluster namespace failed: please attempt the run again, I have updated the cluster after a new version of kluster attempts to default the pg size settings to…"
kind: answer
sources: [TH-0211]
topics: [chronicle, node, herald, keep, tower, code, all]
paths: [tower/src/server.ts, tower/src/lib/signet-restart-client.ts, tower/spec/behavior/signet-restart-client.spec.ts, tower/TESTING.md, keep/src/server.ts, keep/src/lib/signet-restart-client.ts, keep/spec/behavior/signet-restart-client.spec.ts, keep/TESTING.md, herald/src/server.ts, herald/src/lib/signet-restart-client.ts, herald/spec/behavior/signet-restart-client.spec.ts, herald/TESTING.md, chronicle/src/server.ts, chronicle/src/lib/signet-restart-client.ts, chronicle/spec/behavior/signet-restart-client.spec.ts, chronicle/TESTING.md, design/system/overview.md, design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md, design/issues/summary.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md]
date: 2026-12-15
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0176 flai serve's checks against S-0099's kluster namespace failed: please attempt the run again, I have updated the cluster after a new version of kluster attempts to default the pg size settings to…

The operator, bytepunx, answered TH-0211 at 2026-12-15T23:14:34Z.

What was asked:

```text
flai serve's checks of S-0099 against its namespace `s-0099` at f3464f9cf32af7654291d7e0d659d2c1f2ba880c ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0099-20261209T014217Z.log`.
```

The answer:

```text
please attempt the run again, I have updated the cluster after a new version of kluster attempts to default the pg size settings to small instead of micro.
```

Source: TH-0211.
