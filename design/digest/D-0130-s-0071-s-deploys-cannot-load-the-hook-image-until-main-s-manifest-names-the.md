---
id: D-0130
title: "s-0071's deploys cannot load the hook image until main's manifest names the hook component: let's go with a and I would like for the agent to do it"
kind: answer
sources: [TH-0136]
topics: [release, kluster, signet, helm, integration, shell, chart, code, all]
paths: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, integration/README.md, scripts/README.md, system-flow.yaml, design/tech/helm.md, chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, scripts/test.sh, chart/README.md, chart/templates/herald/deployment.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-secret.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/tests/baseline.yaml, integration/scripts/chronicle-tls-front.mjs, design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0130 s-0071's deploys cannot load the hook image until main's manifest names the hook component: let's go with a and I would like for the agent to do it

The operator, bytepunx, answered TH-0136 at 2026-12-03T23:12:59Z.

What was asked:

```text
The chart deploy needs the hook image in the cluster. T-0308 added a `hook` component to `kluster.components` in `system-flow.yaml` on `story/S-0071` (commit 1a423a27), but `flai kluster deploy` reads the components from the main checkout's manifest. So the s-0071 deploy at 4b68f641 built and loaded the eight services only, and no `authstar-chart-hook` image. A chart deploy in s-0071 now would stop at the hook Job: the image cannot be pulled, and helm times out.
```

The answer:

```text
let's go with a and I would like for the agent to do it.
```

Source: TH-0136.
