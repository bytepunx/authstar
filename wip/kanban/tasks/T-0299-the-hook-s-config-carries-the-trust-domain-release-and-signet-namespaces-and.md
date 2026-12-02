---
id: T-0299
type: task
nature: feature
title: The hook's config carries the trust domain, release and signet namespaces, and the hook.policies.create switch from the chart's values
status: backlog
parent: S-0069
owner: bytepunx
created: 2026-11-29T13:46:59Z
updated: 2026-11-29T13:46:59Z
transitions: []
stream: S-0069
tags: [hook]
touches: [chart/hook/src/config.ts, chart/hook/src/config.test.ts, chart/templates/hook-configmap.yaml, chart/values.yaml]
---
# T-0299 The hook's config carries the trust domain, release and signet namespaces, and the hook.policies.create switch from the chart's values

## Work

Pass `global.trustDomain`, `global.signet.namespace`, `.Release.Namespace`, and a new `hook.policies.create` (default `true`) from `chart/values.yaml` through `chart/templates/hook-configmap.yaml` to the hook, and read them in `chart/hook/src/config.ts`, failing with the key's name when the trust domain or a namespace is empty. Cover them in `config.test.ts`. It waits for nothing in this story and runs beside the policies module: they share no file.

## Done when

- `flai test chart/hook/src/config.ts` passes with the new fields, a missing trust domain, and the switch off
- `helm template chart` renders the new ConfigMap keys

## Notes
