---
id: D-0118
title: "Acceptance sent back: bytepunx sent S-0065 back from review to in-progress by hand: I do not want docker images published to github, I want them published to Docker Hub"
kind: answer
sources: [TH-0131, S-0065]
topics: [release, ci, docker, images, kluster, signet, all]
paths: [".github/workflows/release-images.yml", scripts/release-image.sh, scripts/release-image.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, design/system/release.md, design/system/README.md, design/system/overview.md, ".github/workflows/ci.yml"]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0118 Acceptance sent back: bytepunx sent S-0065 back from review to in-progress by hand: I do not want docker images published to github, I want them published to Docker Hub

Component images are published to Docker Hub, not to GitHub's container registry (ghcr.io). The Docker credentials are org-wide secrets that already exist; this entry does not hold their names or values.

The operator, bytepunx, sent S-0065 back from review to in-progress on TH-0131: "Incorrect implementation and missing checked criteria". S-0065 had pushed each released image to `ghcr.io` alone, on TH-0126's then-unanswered recommendation, while `chart/values.yaml` still pulls `bytepunx/authstar-*` from Docker Hub. S-0065's agent asked whether to push to both registries, as signet's `release-server.yml` does, to Docker Hub alone, or to ghcr alone, and recommended both.

The operator answered at 2026-12-02T20:31:10Z, overruling the recommendation to push to both:

```text
I do not want docker images published to github, I want them published to Docker Hub. Org-wide secrets exist for docker credentials.
```

So a release or CI workflow that publishes an authstar image pushes it to Docker Hub only, with the org-wide Docker credentials, and pushes nothing to ghcr.io.

Source: TH-0131, S-0065.
