---
id: D-0115
title: Until S-0071 makes the kluster deploy install the chart, a chart or hook story's criteria are proven by the hook's behaviour tests and helm template, not by a kluster run
kind: decision
sources: [S-0070, S-0066, S-0068]
topics: [helm, hook, kluster, testing, release, chart]
paths: [chart/hook/src, scripts/kluster-deploy.sh, chart/tests/render.test.sh, integration/manifests]
date: 2026-12-02
status: absorbed
absorbed_by: "design/tech/helm.md#where-it-is-used"
asked_again: []
cited: [S-0069]
---

# D-0115 Until S-0071 makes the kluster deploy install the chart, a chart or hook story's criteria are proven by the hook's behaviour tests and helm template, not by a kluster run

The kluster deploy installs authstar from the static harness, not from the chart, until S-0071 changes that. So nothing a chart or hook story changes runs in its kluster namespace, and a kluster run cannot prove it.

S-0070's narrative records under Decisions: "The kluster deploy does not install the chart until S-0071, so the hook's check cannot be proven in kluster here; the criteria are verified by the hook's behaviour tests." Its RabbitMQ check was proven by `chart/hook/src/rabbitmq-check.test.ts` and `chart/hook/src/runner.test.ts`, and its values switch by `helm template` with the switch true, false, and absent. The operator accepted S-0070 on 2026-12-02.

S-0066 did the same for a template-only change. Its narrative records: "No kluster deploy before review: the kluster deploy installs integration/manifests, not the chart, until S-0071, so it does not exercise this change. The render test covers criteria 1 to 6." Its render test is `chart/tests/render.test.sh` (D-0121). The operator accepted S-0066 on 2026-12-03.

S-0068 went one step further: it did not redeploy after its branch gained chart-only commits past the commit its checks passed at. Its narrative records: "Did not redeploy kluster at f6d21f5. The harness deploys integration/manifests, not chart/, so the head's further chart changes cannot change what the golden path runs. The checks passed at c920923." The operator accepted S-0068 on 2026-12-03 with its checks at c920923 and its head at f6d21f5.

This bears on the chart stories planned before S-0071. Acceptance still needs a passing deploy and checks while the kluster host action is on (D-0057); S-0070's namespace deploy and checks passed at d64d58a, though they exercised the harness, not the chart. Once S-0071 lands, the kluster deploy installs the chart, and this entry no longer holds.

Source: S-0070 (`wip/archive/agents/S-0070.md` § Decisions); S-0066 (`wip/archive/agents/S-0066.md` § Decisions); S-0068 (`wip/archive/agents/S-0068.md` § Decisions).
