---
id: T-0304
type: task
nature: feature
title: The hook's config reads hook.checks.rabbitmq from the chart's values, on by default
status: done
parent: S-0070
owner: bytepunx
created: 2026-11-29T13:47:25Z
updated: 2026-12-02T19:19:11Z
transitions:
  - to: ready
    at: 2026-12-02T19:16:43Z
    by: agent-S-0070
  - to: in-progress
    at: 2026-12-02T19:16:44Z
    by: agent-S-0070
  - to: done
    at: 2026-12-02T19:19:11Z
    by: agent-S-0070
stream: S-0070
tags: [hook]
touches: [chart/hook/src/config.ts, chart/hook/src/config.test.ts, chart/templates/hook-configmap.yaml, chart/values.yaml]
usage:
  source: log
  seconds: 147
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 21
      output: 5033
      cache_read: 1558884
      cache_write: 26123
      cost: 0.6045
---
# T-0304 The hook's config reads hook.checks.rabbitmq from the chart's values, on by default

## Work

Add `hook.checks.rabbitmq` (default `true`) to `chart/values.yaml`, pass it through `chart/templates/hook-configmap.yaml`, and read it in `chart/hook/src/config.ts`, with a case in `config.test.ts`. It waits for nothing and runs beside the check module, with which it shares no file.

## Done when

- `flai test chart/hook/src/config.ts` passes with the switch on, off, and absent

## Notes
