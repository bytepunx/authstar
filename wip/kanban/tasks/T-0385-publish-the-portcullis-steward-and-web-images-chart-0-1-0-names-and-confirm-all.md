---
id: T-0385
type: task
nature: remediation
title: Publish the portcullis, steward, and web images chart 0.1.0 names, and confirm all nine default images pull anonymously
status: backlog
parent: S-0088
owner: bytepunx
created: 2026-12-05T20:14:43Z
updated: 2026-12-05T20:14:43Z
transitions: []
stream: S-0088
tags: [chart, release]
after: [T-0381]
---
# T-0385 Publish the portcullis, steward, and web images chart 0.1.0 names, and confirm all nine default images pull anonymously

## Work

`portcullis/v0.4.0`, `steward/v0.1.2`, and `web/v0.1.0` predate `release-images.yml`, so their images were never pushed, and they are still each component's newest tag. `bytepunx/authstar-chart-hook:v0.1.0` was pushed but its repository is private, so it answers 401 anonymously.

- Dispatch the images workflow on each of the three tags, as `design/system/release.md` § Default image tags says, and wait for each run to pass:

  ```sh
  gh workflow run release-images.yml --ref portcullis/v0.4.0
  gh workflow run release-images.yml --ref steward/v0.1.2
  gh workflow run release-images.yml --ref web/v0.1.0
  ```

- Making `bytepunx/authstar-chart-hook` public is a Docker Hub setting only the operator can change. Ask on a thread on S-0088 unless the plan's thread has settled it, and block this task until it is done.
- Then run the guard of T-0381 against the tags the next chart release stamps: `scripts/chart-package.sh` with a scratch version and out folder, in the story's worktree. It needs `helm`, `node`, `yq`, and `crane`; `crane` is not on the host, so install it in a scratch location and say so, as `tooling.md` asks.
- Write the runs' ids and the check's output in this task's Notes.

Waits for T-0381: its anonymous check is what confirms the images. Changes no file in the repository.

## Done when

- The three `release-images.yml` runs passed.
- `scripts/chart-package.sh` stamps all nine images and packages the chart, its check reading each image anonymously.

## Notes
