---
id: D-0123
title: "Every chart template that reads a service's signet setting includes the authstar.signet helper, which falls back to the global block, never .Values.<service>.signet directly"
kind: decision
sources: [S-0066, T-0289]
topics: [chart, helm, signet, release]
paths: [chart/templates/_helpers.tpl, chart/templates/hook-secret.yaml, chart/templates/hook-configmap.yaml, chart/values.yaml]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0123 Every chart template that reads a service's signet setting includes the authstar.signet helper, which falls back to the global block, never .Values.<service>.signet directly

Since S-0066 the chart takes signet's coordinates once, under `global` (ADR-0118). The `authstar.signet` helper in `chart/templates/_helpers.tpl`, called as `{{ include "authstar.signet" (list $ "<service>" "<key>") }}` with a key of `trustDomain`, `namespace`, `addr`, or `adminAddr`, renders the service's own `.Values.<service>.signet.<key>` when set, else the global one, and fails naming the global key when both are empty. The hook's admin address has its own helper, `authstar.hookSignetAdminAddr`.

So a template that reads `.Values.<service>.signet.<key>` by hand renders empty on a default install. S-0066's narrative records why T-0289 widened its touches to `chart/templates/hook-secret.yaml`: "it read each service's signet.namespace for the hook's secrets.json exactly as the ConfigMap did, so it had to use the helper too, or the render would have broken." A new workload that needs a service's signet settings, such as a CronJob on keep's or herald's image, includes the helper too.

Source: S-0066 (`wip/archive/agents/S-0066.md` § Decisions), T-0289; ADR-0118 § Decision.
