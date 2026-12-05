---
id: D-0129
title: "Criterion 4's default-namespace run needs a promote I cannot run: a"
kind: answer
sources: [TH-0135, S-0071, TH-0139]
topics: [release, kluster, signet, helm, integration, shell, chart, code, all]
paths: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, integration/README.md, scripts/README.md, system-flow.yaml, design/tech/helm.md, chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, scripts/test.sh]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0129 Criterion 4's default-namespace run needs a promote I cannot run: a

A story's agent cannot deploy into the default namespace `authstar`: that is `flai kluster promote`, which flai guard refuses it, and promote deploys main's head, not the story's branch. So a criterion that asks for the golden path in `authstar` as well as in the story's namespace cannot be met by the agent alone before review.

S-0071's agent asked on TH-0135 and recommended (a): verify in the story's own namespace, `s-0071`, through the migration `authstar` will go through. First a deploy on the old manifest path, then the chart deploy over it, then a redeploy over running services, then a teardown, a fresh chart deploy, and a redeploy, with the golden path after each chart deploy. The default-namespace half of the criterion stays unticked, with that reason in the story's Notes, and is verified by the first `flai kluster promote` after acceptance. Option (b) was the operator running the deploy from the story's worktree into `authstar` by hand.

The operator, bytepunx, answered "a" at 2026-12-03T22:23:36Z. The agent recorded it and resolved the thread: "Operator chose (a): verify in s-0071; the default namespace is verified by the first promote after acceptance."

At review the operator did not accept that: on 2026-12-04 they sent S-0071 back with "Missing criteria" (TH-0139), for the unticked default-namespace half. The agent then gave the operator the commands to run the deploy and the golden path into `authstar` from the story's worktree, and the operator ran them, saving each log for the agent to read (D-0133). The criterion was ticked only after the redeploy there passed 33 of 33, and the operator accepted S-0071 on 2026-12-05.

So a criterion that names the default namespace is met before review, by the operator's run from the story's worktree with the commands the agent gives, not left unticked for the first promote after acceptance.

Source: TH-0135 (S-0071), TH-0139.
