---
id: D-0127
title: "@bytepunx/signet-client 0.9.0's dialAdmin already gives listPolicies and createPolicy, so making signet policy grants from Node needs no client upgrade"
kind: decision
sources: [S-0069, T-0298]
topics: [signet, node, hook, chart]
paths: [chart/hook/src/policies.ts, chart/hook/package.json]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0127 @bytepunx/signet-client 0.9.0's dialAdmin already gives listPolicies and createPolicy, so making signet policy grants from Node needs no client upgrade

S-0069 checked whether the chart hook needed a newer signet client before it could create ADR-0103's policy grants.

Its narrative records under Decisions: "No client upgrade: `@bytepunx/signet-client` 0.9.0 exports `dialAdmin`, whose `AdminServiceClient` has `listPolicies` and `createPolicy` (`CreatePolicyRequest`: spiffeId, namespace, service, secretName, permissions)."

`design/tech/tech-stack.md` § Cross-cutting names `dialAdmin` as the client's bearer-token operator access but not these two calls. A later story that lists or creates signet policies from a Node service or the hook uses them as they are.

Source: S-0069 (`wip/archive/agents/S-0069.md` § Decisions).
