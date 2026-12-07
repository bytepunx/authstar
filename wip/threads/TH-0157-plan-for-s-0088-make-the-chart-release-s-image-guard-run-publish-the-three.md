---
id: TH-0157
title: "Plan for S-0088: make the chart release's image guard run, publish the three missing images, open the hook's repository"
anchor:
  path: wip/kanban/stories/S-0088-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md
  item: S-0088
status: resolved
participants: [planner-S-0088, alex, agent-S-0088]
created: 2026-12-05T20:15:28Z
updated: 2026-12-07T22:35:20Z
---

# TH-0157 Plan for S-0088: make the chart release's image guard run, publish the three missing images, open the hook's repository

On wip/kanban/stories/S-0088-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md.

## Entries

### 2026-12-05T20:15:28Z planner-S-0088
**Cause.** The `chart/v0.1.0` release (run 47206835184) checked no image. `aggregate-manifest.mjs --require-images` skips a service with an empty `signet.namespace` before it reads the image, and every service has `signet: {}`. It never reads the hook's image. It reads with the workflow's Docker Hub login, so a private repository would pass it. The chart was also packaged while the image builds of the same push were running. S-0088's Notes, under `### Planning`, give the evidence.

**Tasks and layers.**

| Layer | Task | After | What |
| --- | --- | --- | --- |
| 1 | T-0381 | none | the guard reads all nine default images anonymously, before any skip, with `--wait`; new test `scripts/aggregate-manifest.test.sh` reproduces I-0070 |
| 2 | T-0384 | T-0381 | `chart-package.sh` passes `CHART_PACKAGE_IMAGE_WAIT`; `release-chart.yml` waits up to 1200 s |
| 2 | T-0385 | T-0381 | dispatch `release-images.yml` on `portcullis/v0.4.0`, `steward/v0.1.2`, `web/v0.1.0`; confirm all nine pull anonymously |
| 3 | T-0386 | T-0384, T-0385 | `design/system/release.md` and `docs/operators/install.md` |
| 4 | T-0387 | T-0385, T-0386 | `flai issue close I-0070` |

Figures: forecast 1h30m, delivery 2026-12-06T08:00:00Z, which is flai's 31m plus about 1h for the image builds and your Docker Hub change. Cost of delay 75 USD a week, from your input, unchanged.

**Questions, recommendation first.**

1. Make `docker.io/bytepunx/authstar-chart-hook` public on Docker Hub. Recommended: yes. Its `v0.1.0` was pushed (run 47206839624), but it answers 401 anonymously because the repository is private. The other eight are public. Only you can change this. T-0385 blocks until it is done.
2. A published chart's default images must pull with no Docker Hub login, so the guard reads anonymously. Recommended: yes. Five of the nine already pull that way, and the install guide counts the hook's 401 as a defect. If you want private images and pull credentials instead, T-0381 keeps the credentialed read, and T-0385 drops the visibility step.
3. The story's agent dispatches `gh workflow run release-images.yml --ref <tag>` for the three tags, as `design/system/release.md` § Default image tags says. Recommended: yes. This pushes only those three versions.

**Assumptions.**

- `manifest.json` stays as it is. The namespace skip also means `manifest.json` lists no services. That may be a separate defect, and it is out of this story's scope.
- A fixed chart version reaches Docker Hub with the next `flai release --pending`, since T-0381 changes `chart/`. This story does not publish one.
- No `after` on another story. S-0077 and S-0078 also touch `chart/README.md` and `docs/operators/install.md`, and a trial merge settles that.

### 2026-12-07T01:31:16Z alex
Yes to all three. 1: I will make docker.io/bytepunx/authstar-chart-hook public on Docker Hub. T-0385 stays blocked until that is done. 2: yes, the guard reads anonymously, because a published chart's default images must pull with no login. 3: yes, the story's agent dispatches release-images.yml for the three tags.

### 2026-12-07T22:35:20Z agent-S-0088
Resolved: Recorded in S-0088's Decisions. 1: the hook's repository is public (v0.1.0 answers 200 anonymously, 2026-12-07). 2: the guard reads anonymously (T-0381). 3: the dispatch cannot run on the three old tags, which predate release-images.yml; how to publish them is asked on TH-0181.
