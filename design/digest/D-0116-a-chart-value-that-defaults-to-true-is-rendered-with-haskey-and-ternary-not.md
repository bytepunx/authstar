---
id: D-0116
title: A chart value that defaults to true is rendered with hasKey and ternary, not Helm's default, because default turns an explicit false into true
kind: decision
sources: [S-0070, S-0068]
topics: [helm, hook, release, chart]
paths: [chart/templates/hook-configmap.yaml, chart/values.yaml, chart/templates/db-init-job.yaml, chart/templates/keep/pricing-sync-cronjob.yaml, chart/templates/herald/retention-purge-cronjob.yaml]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: [S-0068]
---

# D-0116 A chart value that defaults to true is rendered with hasKey and ternary, not Helm's default, because default turns an explicit false into true

Helm's `default` treats `false` as empty, so `.Values.x | default true` renders `true` when an operator sets `x: false`. A boolean value that is on unless set off has to test whether the key is present instead.

S-0070 met this with `hook.checks.rabbitmq` (ADR-0119), which travels to the hook in its `config.json` as `checks.rabbitmq`. Its narrative records under Decisions: "The switch travels in the hook's config.json (checks.rabbitmq), rendered with hasKey/ternary so an explicit false survives Helm's default; helm template confirmed true, false, and absent." `chart/templates/hook-configmap.yaml` reads:

```text
{{- $checks := .Values.hook.checks | default dict }}
{{- $rabbitmq := ternary $checks.rabbitmq true (hasKey $checks "rabbitmq") }}
```

S-0068 did the same for three more switches: `keep.pricingSync.enabled`, `herald.retentionPurge.enabled`, and `databases.create`. Its narrative records under Decisions: "On-by-default switches (keep.pricingSync.enabled, herald.retentionPurge.enabled, databases.create) are rendered with hasKey/ternary so an explicit false survives (D-0116)." `chart/templates/keep/pricing-sync-cronjob.yaml` reads `{{- if ternary $job.enabled true (hasKey $job "enabled") }}`, and `chart/templates/db-init-job.yaml` reads `ternary $db.create true (hasKey $db "create")`.

A later chart story that adds an on-by-default switch, such as a hook check or a CronJob toggle, renders it the same way, and proves it with `helm template` with the value true, false, and absent.

Source: S-0070 (`wip/archive/agents/S-0070.md` § Decisions); S-0068 (`wip/archive/agents/S-0068.md` § Decisions).
