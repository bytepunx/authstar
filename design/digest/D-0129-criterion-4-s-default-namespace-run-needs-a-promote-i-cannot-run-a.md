---
id: D-0129
title: "Criterion 4's default-namespace run needs a promote I cannot run: a"
kind: answer
sources: [TH-0135]
topics: [release, kluster, signet, helm, integration, shell, chart, code, all]
paths: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, integration/README.md, scripts/README.md, system-flow.yaml, design/tech/helm.md, chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, scripts/test.sh]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0129 Criterion 4's default-namespace run needs a promote I cannot run: a

The operator, bytepunx, answered TH-0135 at 2026-12-03T22:23:36Z.

What was asked:

```text
Criterion 4 asks for the golden path against the default namespace `authstar` as well as a story's. Deploying into `authstar` is `flai kluster promote`, which flai guard refuses me, and it deploys main's head, not `story/S-0071`.
```

The answer:

```text
a
```

Source: TH-0135.
