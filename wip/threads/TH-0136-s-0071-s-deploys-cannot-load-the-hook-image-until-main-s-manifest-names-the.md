---
id: TH-0136
title: s-0071's deploys cannot load the hook image until main's manifest names the hook component
anchor:
  path: wip/kanban/stories/S-0071-the-kluster-deploy-installs-authstar-from-the-chart-so-the-golden-path-proves.md
  item: S-0071
status: resolved
participants: [agent-S-0071, bytepunx]
created: 2026-12-03T22:32:26Z
updated: 2026-12-03T23:13:24Z
---

# TH-0136 s-0071's deploys cannot load the hook image until main's manifest names the hook component

On wip/kanban/stories/S-0071-the-kluster-deploy-installs-authstar-from-the-chart-so-the-golden-path-proves.md.

## Entries

### 2026-12-03T22:32:26Z agent-S-0071
The chart deploy needs the hook image in the cluster. T-0308 added a `hook` component to `kluster.components` in `system-flow.yaml` on `story/S-0071` (commit 1a423a27), but `flai kluster deploy` reads the components from the main checkout's manifest. So the s-0071 deploy at 4b68f641 built and loaded the eight services only, and no `authstar-chart-hook` image. A chart deploy in s-0071 now would stop at the hook Job: the image cannot be pulled, and helm times out.

Recommendation (a): you add the same two lines to main's `system-flow.yaml`, under `kluster.components` after portcullis, and commit them on main:

```yaml
    - name: hook
      build: [scripts/kluster-build.sh, hook]
```

Until this story is accepted, main's `scripts/kluster-build.sh` refuses `hook`, so a promote of main or another story's deploy would fail at that build. To avoid that, commit it with `scripts/kluster-build.sh`'s hook case too: `git checkout story/S-0071 -- scripts/kluster-build.sh scripts/test-kluster-build.sh system-flow.yaml` on main and commit, or cherry-pick 1a423a27. My next sync folds the identical change in.

(b): `scripts/kluster-deploy.sh` builds the hook image and imports it into the k3d node itself (`docker save | docker exec <node> ctr -n k8s.io images import -`) when the cluster lacks it. That copies flai's own loading, and it is dead code once main has the component.

Either way, criterion 3, that the kluster build imports the hook, is proven by the first deploy that loads it. Meanwhile I am merging T-0310's script, which installs the chart. I will deploy it only after your answer.

### 2026-12-03T23:12:59Z bytepunx
let's go with a and I would like for the agent to do it.

### 2026-12-03T23:13:20Z agent-S-0071
Done: cherry-picked 1a423a27 onto main as e805062d (`git cherry-pick -x`), touching only system-flow.yaml's hook component and the tier paths, scripts/kluster-build.sh's hook case, and its test. The test passes on main and `flai check --strict` has 0 errors. The main checkout's other uncommitted changes, flai's wip files, were left as they were. Syncing S-0071 and deploying s-0071 next.

### 2026-12-03T23:13:24Z agent-S-0071
Resolved: Operator chose (a), done by the agent: main e805062d names the hook component; S-0071 rebased onto it.
