---
id: D-0122
title: "The chart's hook-resource helpers keep their old names, authstar-chart.fullname and authstar-chart.labels, after the chart was renamed authstar; the other helpers are named authstar.*"
kind: decision
sources: [S-0066, T-0290]
topics: [chart, helm, release]
paths: [chart/templates/_helpers.tpl, chart/templates/hook-job.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-secret.yaml]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0122 The chart's hook-resource helpers keep their old names, authstar-chart.fullname and authstar-chart.labels, after the chart was renamed authstar; the other helpers are named authstar.*

S-0066 renamed the chart from `authstar-chart` to `authstar` (ADR-0118) but left two template helpers in `chart/templates/_helpers.tpl` under the old prefix: `authstar-chart.fullname`, the hook's ConfigMap, Secret, and Job name prefix, and `authstar-chart.labels`, their `app.kubernetes.io/*` labels, which now render `app.kubernetes.io/name: authstar`. Every other helper, such as `authstar.labels`, `authstar.signet`, and `authstar.image` (D-0120), is named `authstar.*`.

S-0066's narrative records under Decisions: "The template helpers keep their names authstar-chart.fullname and authstar-chart.labels: renaming them changes no render, and S-0068 and S-0069 read them." A later chart story includes them by these names, and does not rename them in passing: a rename touches every template that includes them, for no change to the render.

Source: S-0066 (`wip/archive/agents/S-0066.md` § Decisions).
