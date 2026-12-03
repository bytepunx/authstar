---
id: D-0118
title: "Acceptance sent back: bytepunx sent S-0065 back from review to in-progress by hand: I do not want docker images published to github, I want them published to Docker Hub"
kind: answer
sources: [TH-0131, S-0065, TH-0126]
topics: [release, ci, docker, images, kluster, signet, all]
paths: [".github/workflows/release-images.yml", scripts/release-image.sh, scripts/release-image.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, design/system/release.md, design/system/README.md, design/system/overview.md, ".github/workflows/ci.yml"]
date: 2026-12-02
status: absorbed
absorbed_by: "design/system/release.md#images"
asked_again: []
cited: [S-0067]
---

# D-0118 Acceptance sent back: bytepunx sent S-0065 back from review to in-progress by hand: I do not want docker images published to github, I want them published to Docker Hub

Component images are published to Docker Hub, not to GitHub's container registry (ghcr.io). The Docker credentials are org-wide secrets of the bytepunx GitHub organisation; the release workflow logs in with them as `ci.yml` does. This entry holds no value of theirs.

The operator, bytepunx, sent S-0065 back from review to in-progress on TH-0131: "Incorrect implementation and missing checked criteria". S-0065 had pushed each released image to `ghcr.io` alone, on TH-0126's then-unanswered recommendation, while `chart/values.yaml` still pulls `bytepunx/authstar-*` from Docker Hub. S-0065's agent asked whether to push to both registries, as signet's `release-server.yml` does, to Docker Hub alone, or to ghcr alone, and recommended both.

The operator answered at 2026-12-02T20:31:10Z, overruling the recommendation to push to both:

```text
I do not want docker images published to github, I want them published to Docker Hub. Org-wide secrets exist for docker credentials.
```

S-0065 (accepted 2026-12-02) followed it with T-0328: `scripts/release-image.sh` publishes to `docker.io/bytepunx`, and the workflow drops `packages: write`. Its narrative records that this "supersedes the earlier ghcr decision", and that the test gate before publish its agent offered on TH-0131 "was not asked for, so it is not added."

The operator said it again on TH-0126 at 2026-12-02T21:13:59Z, for the images only: "the docker images should go to Docker Hub using the org credentials in the bytepunx github org". The chart may publish to GitHub (D-0119).

So a release or CI workflow that publishes an authstar image pushes it to Docker Hub only, with the org-wide Docker credentials, and pushes nothing to ghcr.io.

Source: TH-0131, S-0065 (`wip/archive/agents/S-0065.md` § Decisions), TH-0126.
