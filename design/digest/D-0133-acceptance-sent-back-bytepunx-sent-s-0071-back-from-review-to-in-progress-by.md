---
id: D-0133
title: "Acceptance sent back: bytepunx sent S-0071 back from review to in-progress by hand: The first script consistently exits with the error: [12:51:52] starting port-forwards [13:36:55] ERROR…"
kind: answer
sources: [TH-0139]
topics: [release, kluster, signet, helm, integration, shell, chart, code, all]
paths: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, integration/README.md, scripts/README.md, system-flow.yaml, design/tech/helm.md, chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, scripts/test.sh, chart/README.md, chart/templates/herald/deployment.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-secret.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/tests/baseline.yaml, integration/scripts/chronicle-tls-front.mjs, design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md, scripts/harness-config.test.mjs, scripts/kluster-deploy.test.sh]
date: 2026-12-04
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0133 Acceptance sent back: bytepunx sent S-0071 back from review to in-progress by hand: The first script consistently exits with the error: [12:51:52] starting port-forwards [13:36:55] ERROR…

The operator, bytepunx, answered TH-0139 at 2026-12-04T20:58:27Z.

What was asked:

```text
bytepunx sent S-0071 back from review to in-progress by hand: Missing criteria
```

The answer:

```text
The first script consistently exits with the error: [12:51:52] starting port-forwards [13:36:55] ERROR: port-forward to tower:8080 never became ready
```

The operator, bytepunx, answered TH-0139 again at 2026-12-04T22:10:58Z.

The answer:

```text
when running the golden path script on the first pass, I no longer get the same error, but I do see 5 different failures. I cannot paste the entire contents of the output here
```

The operator, bytepunx, answered TH-0139 again at 2026-12-04T22:59:20Z.

The answer:

```text
saved
```

The operator, bytepunx, answered TH-0139 again at 2026-12-04T23:11:03Z.

The answer:

```text
saved
```

The operator, bytepunx, answered TH-0139 again at 2026-12-05T03:30:35Z.

The answer:

```text
saved
```

The operator, bytepunx, answered TH-0139 again at 2026-12-05T19:17:59Z.

The answer:

```text
saved
```

The operator, bytepunx, answered TH-0139 again at 2026-12-05T19:29:49Z.

The answer:

```text
saved
```

Source: TH-0139.
