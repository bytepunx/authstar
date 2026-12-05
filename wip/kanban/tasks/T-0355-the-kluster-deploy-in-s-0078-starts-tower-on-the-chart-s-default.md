---
id: T-0355
type: task
nature: remediation
title: The kluster deploy in s-0078 starts tower on the chart's default adminUpstreamBase, naming web in s-0078
status: backlog
parent: S-0078
owner: bytepunx
created: 2026-12-05T19:38:20Z
updated: 2026-12-05T19:38:20Z
transitions: []
stream: S-0078
tags: [tower, chart]
after: [T-0335, T-0336]
---
# T-0355 The kluster deploy in s-0078 starts tower on the chart's default adminUpstreamBase, naming web in s-0078

## Work

Prove the fix in a namespace other than `authstar-platform`. Run `flai kluster deploy S-0078 --job`, then `flai checks run S-0078 --job`. The story's namespace is `s-0078`. Tower requires the field (T-0335) and the harness leaves it unset, so tower starts only if the chart's default (T-0336) reaches its bundle.

After the deploy, read tower's config from the hook's ConfigMap in `s-0078`. Confirm `provisioning.adminUpstreamBase` is `http://web.s-0078.svc.cluster.local:3000`. Write the command and the value you saw in this task's Notes. When the deploy or a check fails, fix the cause in T-0335's or T-0336's files and say so in the story's narrative.

Waits for T-0335 and T-0336, because it deploys what both build.

## Done when

- The kluster deploy and checks pass at the story branch's head.
- The task's Notes record the `adminUpstreamBase` the deploy rendered for tower, naming web in `s-0078`.

## Notes
