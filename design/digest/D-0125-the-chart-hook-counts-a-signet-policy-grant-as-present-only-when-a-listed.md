---
id: D-0125
title: The chart hook counts a signet policy grant as present only when a listed policy has the writer's SPIFFE ID, the target's namespace-and-service pattern, and put or wildcard permissions
kind: decision
sources: [S-0069, T-0298]
topics: [chart, hook, signet, node]
paths: [chart/hook/src/policies.ts, chart/hook/src/policies.test.ts, chart/hook/src/testing/fakeAdminClient.ts]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0125 The chart hook counts a signet policy grant as present only when a listed policy has the writer's SPIFFE ID, the target's namespace-and-service pattern, and put or wildcard permissions

The hook's grant reconcile, `chart/hook/src/policies.ts`, lists signet's policies and creates only the ADR-0103 grants it does not find. S-0069 set what "found" means.

Its narrative records under Decisions: "A grant counts as present when a listed policy has its SPIFFE ID, the pattern `<signetNamespace>/<target>/*`, and permissions holding `put` or `*`; the harness matched ID and pattern only." So a policy with the right ID and pattern but without `put` or the wildcard does not count, and the hook creates the grant, where the old harness provisioning would have skipped it.

The reconcile is tested against a fake admin client, `chart/hook/src/testing/fakeAdminClient.ts`, beside `fakeGitOpsClient.ts`.

Source: S-0069 (`wip/archive/agents/S-0069.md` § Decisions); ADR-0103.
