---
id: D-0133
title: "Acceptance sent back: bytepunx sent S-0071 back from review to in-progress by hand: The first script consistently exits with the error: [12:51:52] starting port-forwards [13:36:55] ERROR…"
kind: answer
sources: [TH-0139, S-0071]
topics: [release, kluster, signet, helm, integration, shell, chart, code, all]
paths: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, integration/values/kluster.yaml, integration/README.md, scripts/README.md, system-flow.yaml, design/tech/helm.md, chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, scripts/test.sh, chart/README.md, chart/templates/herald/deployment.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-secret.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/tests/baseline.yaml, integration/scripts/chronicle-tls-front.mjs, design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md, scripts/harness-config.test.mjs, scripts/kluster-deploy.test.sh]
date: 2026-12-04
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0133 Acceptance sent back: bytepunx sent S-0071 back from review to in-progress by hand: The first script consistently exits with the error: [12:51:52] starting port-forwards [13:36:55] ERROR…

The operator, bytepunx, sent S-0071 back from review on 2026-12-04 because criterion 4's default-namespace half was unticked. S-0071's agent cannot deploy into or read `authstar` (D-0129, D-0132), so it asked the operator, on TH-0139, to run the deploy and the golden path there from the story's worktree with the exports it gave.

The operator's first answers were the run's last lines: "ERROR: port-forward to tower:8080 never became ready" (D-0136), then "I do see 5 different failures. I cannot paste the entire contents of the output here."

So the agent asked for each run's output to be saved with `2>&1 | tee bin/S-0071/<name>.log`, in the worktree's git-ignored `bin/<story>/` folder, and for a reply of "saved". The operator answered "saved" five times, at 2026-12-04T22:59:20Z, 23:11:03Z, 2026-12-05T03:30:35Z, 19:17:59Z, and 19:29:49Z, and the agent read each log itself. The read-only and repair scripts it asked the operator to run went into the same folder.

That is the precedent: when the operator runs a long command for a story's agent, the agent names a log file under `bin/<story>/` and asks for "saved", rather than for pasted output. A script it asks the operator to run that reads a service's log redacts any key and reads the container's whole log, not a recent window: S-0071's first `authstar-keep-log.sh` looked back 3 hours and came back empty.

What the runs found was outside the chart: the harness's port-forwards (D-0135, D-0136, T-0331), the golden path's admin account in a long-lived namespace holding no grants (D-0048, I-0076), and services outliving their workload certificate (D-0134, I-0077). The redeploy into `authstar` passed 33 of 33, and the operator accepted S-0071 on 2026-12-05.

Source: TH-0139 (S-0071).
