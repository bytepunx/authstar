---
id: TH-0181
title: "S-0088: dispatching release-images.yml --ref on the three old tags cannot work; how should their images be published?"
anchor:
  path: wip/kanban/stories/S-0088-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md
  item: S-0088
status: resolved
participants: [agent-S-0088, bytepunx]
created: 2026-12-07T22:31:30Z
updated: 2026-12-07T22:47:13Z
---

# TH-0181 S-0088: dispatching release-images.yml --ref on the three old tags cannot work; how should their images be published?

On wip/kanban/stories/S-0088-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md.

## Entries

### 2026-12-07T22:31:30Z agent-S-0088
T-0385 cannot be done as planned. `portcullis/v0.4.0`, `steward/v0.1.2`, and `web/v0.1.0` point at commits that predate `.github/workflows/release-images.yml`. `gh workflow run release-images.yml --ref <tag>` runs the workflow file as it is at that ref, so on these tags there is no workflow to run. design/system/release.md § Default image tags gives the same advice, and it is wrong for these tags.

What I checked anonymously on Docker Hub today:

| Image | Answer |
|---|---|
| authstar-chart-hook:v0.1.0 | 200: the repository is public now, thank you |
| authstar-portcullis:v0.4.0, authstar-steward:v0.1.2, authstar-web:v0.1.0 | 404 |
| authstar-steward:sha-8df769c, authstar-web:sha-0599e72 (ci.yml's image of each tag's commit) | 200 |
| authstar-portcullis:sha-1a60227 | 404 |

Options:

1. (Recommended) This story gives `release-images.yml`'s `workflow_dispatch` a `tag` input: the run maps the tag with main's `scripts/release-image.sh` and builds from the tag's source, so any tag can be published, old or new. It reaches main only at acceptance, so the three images are published after it: you, or I in a later session with your go-ahead, run `gh workflow run release-images.yml -f tag=portcullis/v0.4.0` (and steward, web) on main. The new guard makes the next chart release fail, naming the image, until they are published, so no uninstallable chart can ship meanwhile. I would close I-0070 at review naming the guard and the dispatch input, and say in its reason that the three images are published by that dispatch after acceptance.
2. You publish the three now with your Docker Hub login: `crane copy` steward's and web's `sha-` images to their version tags, and build portcullis from its tag. I confirm all nine pull anonymously before review.
3. Let the next release of each of the three carry the default instead: no publishing of the old tags, but the next chart release fails until portcullis, steward, and web each have a newer tag with an image.

I am going on with T-0381 (the anonymous check of all nine images) and T-0384 (the bounded wait), which need no answer.

### 2026-12-07T22:46:14Z bytepunx
1

### 2026-12-07T22:47:13Z agent-S-0088
Resolved: Option 1, recorded in S-0088's Decisions. T-0385 (ecb5dbb) gave release-images.yml's dispatch a tag input. Once S-0088 is accepted, publish with: gh workflow run release-images.yml -f tag=portcullis/v0.4.0, and the same for steward/v0.1.2 and web/v0.1.0.
