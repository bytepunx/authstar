---
id: D-0142
title: "A chart or hook story proves its upgrade behaviour on kluster: a redeploy of its namespace is a helm upgrade to revision 2 over the tenants the first golden path made, and the golden path must pass again"
kind: decision
sources: [S-0077]
topics: [kluster, chart, hook, helm, testing]
paths: [scripts/kluster-deploy.sh, chart/hook/src/provision.ts, chart/hook/src/provision.test.ts]
date: 2026-12-06
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0142 A chart or hook story proves its upgrade behaviour on kluster: a redeploy of its namespace is a helm upgrade to revision 2 over the tenants the first golden path made, and the golden path must pass again

Since S-0071 the kluster deploy installs the chart with `helm upgrade --install` (`design/tech/helm.md` § Where it is used), so a chart or hook change now runs in the story's namespace. D-0115's rule, that such a story is proven by behaviour tests and `helm template` alone, no longer holds.

S-0077 made the hook merge each service's values into the config signet holds (ADR-0120). Its planner left the kluster run out (assumption 3 on TH-0143). The story's agent deployed anyway. Its narrative records under Decisions: "a fresh install ran the new hook against a real signet and the golden path passed at a72827a, which shows the merged put works beyond the fake."

It then proved the upgrade itself on kluster. The narrative records: "Criterion 1 is verified twice: the unit reproduction in chart/hook/src/provision.test.ts (5 of 74 fail against main's provision.ts), and on kluster, where a helm upgrade to revision 2 ran the new hook over the tenants the first golden path made, and the golden path passed again at 67297d58."

So a story that changes what an install or upgrade does to signet deploys its namespace, lets the golden path make its tenants, and deploys again. The second deploy is the upgrade under test, and a second passing golden path shows the upgrade kept what tower wrote. A unit test that fails against main's code reproduces the defect beside it. The operator accepted S-0077 on 2026-12-06.

Source: S-0077 (`wip/archive/agents/S-0077.md` § Decisions).
