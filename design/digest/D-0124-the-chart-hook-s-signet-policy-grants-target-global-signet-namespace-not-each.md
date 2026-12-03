---
id: D-0124
title: The chart hook's signet policy grants target global.signet.namespace, not each target service's signet.namespace override, and name the writer by global.trustDomain and the release namespace
kind: decision
sources: [S-0069, T-0298, T-0299]
topics: [chart, hook, helm, signet]
paths: [chart/hook/src/policies.ts, chart/hook/src/config.ts, chart/templates/hook-configmap.yaml, chart/values.yaml]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0124 The chart hook's signet policy grants target global.signet.namespace, not each target service's signet.namespace override, and name the writer by global.trustDomain and the release namespace

S-0069 made the chart's provisioning hook create ADR-0103's four signet policy grants: herald's three `put` grants on tower, keep, and portcullis, and tower's one on portcullis. Each grant needs a writer's SPIFFE ID and a target namespace, and the chart's values hold both a global signet block and a per-service `signet.namespace` override (D-0123).

S-0069's narrative records under Decisions: "The grants' target namespace is `global.signet.namespace`, as criterion 1 says, not each target service's own `signet.namespace` override; the writer's SPIFFE ID uses `global.trustDomain` and `.Release.Namespace`." The hook gets the trust domain, the release and signet namespaces, and the `hook.policies.create` switch from the chart's values through its ConfigMap (T-0299).

So a per-service `signet.namespace` override does not move that service's grant. A later story that wants the override to apply to the grants changes `chart/hook/src/policies.ts` and this rule together.

Source: S-0069 (`wip/archive/agents/S-0069.md` § Decisions); ADR-0103.
