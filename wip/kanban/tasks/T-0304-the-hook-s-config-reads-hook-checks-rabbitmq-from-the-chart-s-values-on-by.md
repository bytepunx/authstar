---
id: T-0304
type: task
nature: feature
title: The hook's config reads hook.checks.rabbitmq from the chart's values, on by default
status: backlog
parent: S-0070
owner: bytepunx
created: 2026-11-29T13:47:25Z
updated: 2026-11-29T13:47:25Z
transitions: []
stream: S-0070
tags: [hook]
touches: [chart/hook/src/config.ts, chart/hook/src/config.test.ts, chart/templates/hook-configmap.yaml, chart/values.yaml]
---
# T-0304 The hook's config reads hook.checks.rabbitmq from the chart's values, on by default

## Work

Add `hook.checks.rabbitmq` (default `true`) to `chart/values.yaml`, pass it through `chart/templates/hook-configmap.yaml`, and read it in `chart/hook/src/config.ts`, with a case in `config.test.ts`. It waits for nothing and runs beside the check module, with which it shares no file.

## Done when

- `flai test chart/hook/src/config.ts` passes with the switch on, off, and absent

## Notes
