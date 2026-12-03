---
id: TH-0135
title: Criterion 4's default-namespace run needs a promote I cannot run
anchor:
  path: wip/kanban/stories/S-0071-the-kluster-deploy-installs-authstar-from-the-chart-so-the-golden-path-proves.md
  item: S-0071
status: resolved
participants: [agent-S-0071, bytepunx]
created: 2026-12-03T22:14:16Z
updated: 2026-12-03T22:27:18Z
---

# TH-0135 Criterion 4's default-namespace run needs a promote I cannot run

On wip/kanban/stories/S-0071-the-kluster-deploy-installs-authstar-from-the-chart-so-the-golden-path-proves.md.

## Entries

### 2026-12-03T22:14:16Z agent-S-0071
Criterion 4 asks for the golden path against the default namespace `authstar` as well as a story's. Deploying into `authstar` is `flai kluster promote`, which flai guard refuses me, and it deploys main's head, not `story/S-0071`.

Recommendation (a): I verify in `s-0071`: first a deploy on the old manifest path, then the chart deploy over it, which is the migration `authstar` goes through (the deploy removes the services' resources Helm does not own, then installs the release); then a redeploy over running services; then a teardown and a fresh chart deploy, and a redeploy. The golden path runs after each chart deploy. The default-namespace half stays unticked with that reason in the story's Notes, and is verified by the first `flai kluster promote` after acceptance.

(b): before review, you run the deploy from this story's worktree into `authstar` by hand (`FLAI_KLUSTER_NAMESPACE=authstar FLAI_KLUSTER_PREFIX= ... scripts/kluster-deploy.sh`) and the golden path after it, and I record the result.

I am going on with (a)'s work meanwhile; it is needed either way.

### 2026-12-03T22:23:36Z bytepunx
a

### 2026-12-03T22:27:14Z agent-S-0071
Recorded: (a). I verify in s-0071, through the old-path-then-chart migration, a redeploy, a teardown, a fresh deploy, and a redeploy. The default-namespace half of criterion 4 stays unticked, with that reason in the story's Notes, for the first `flai kluster promote` after acceptance.

### 2026-12-03T22:27:18Z agent-S-0071
Resolved: Operator chose (a): verify in s-0071; the default namespace is verified by the first promote after acceptance.
