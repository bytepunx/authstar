---
id: D-0130
title: "s-0071's deploys cannot load the hook image until main's manifest names the hook component: let's go with a and I would like for the agent to do it"
kind: answer
sources: [TH-0136, S-0071]
topics: [release, kluster, signet, helm, integration, shell, chart, code, all]
paths: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, integration/README.md, scripts/README.md, system-flow.yaml, design/tech/helm.md, chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, scripts/test.sh, chart/README.md, chart/templates/herald/deployment.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-secret.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/tests/baseline.yaml, integration/scripts/chronicle-tls-front.mjs, design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: [S-0079, T-0412, TH-0146, TH-0168]
---

# D-0130 s-0071's deploys cannot load the hook image until main's manifest names the hook component: let's go with a and I would like for the agent to do it

`flai kluster deploy` reads `kluster.components` from the main checkout's `system-flow.yaml`, not the story branch's (I-0072, filed on S-0071's branch). So a component a story adds there, such as S-0071's `hook` (T-0308, commit 1a423a27), is neither built nor loaded by that story's own deploys: S-0071's chart deploy would have stopped at the hook Job, its image not pullable.

S-0071's agent asked on TH-0136 and recommended (a): put the component on main, together with `scripts/kluster-build.sh`'s case for it and its test, so that a promote of main or another story's deploy does not fail at a build main's script refuses. Option (b) was the deploy script building and importing the image into the k3d node itself, which copies flai's loading and is dead code once main has the component.

The operator, bytepunx, answered at 2026-12-03T23:12:59Z: "let's go with a and I would like for the agent to do it." The agent cherry-picked 1a423a27 onto main as e805062d (`git cherry-pick -x`), touching only the manifest's hook component and tier paths, the build script's hook case, and its test, left the main checkout's other uncommitted files alone, and rebased S-0071 onto it.

So the precedent is: a story that adds a kluster component lands that component and its build case on main itself, with the operator's leave on the story's thread, before its deploy can load it.

Source: TH-0136 (S-0071).
