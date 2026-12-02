---
id: TH-0131
title: "Acceptance sent back: bytepunx sent S-0065 back from review to in-progress by hand"
anchor:
  path: wip/kanban/stories/S-0065-a-component-tag-publishes-that-service-s-image-under-the-same-version-the-chart.md
  item: S-0065
status: resolved
participants: [flai, agent-S-0065, bytepunx, flai serve]
created: 2026-12-02T20:07:34Z
updated: 2026-12-02T20:37:28Z
---

# TH-0131 Acceptance sent back: bytepunx sent S-0065 back from review to in-progress by hand

On wip/kanban/stories/S-0065-a-component-tag-publishes-that-service-s-image-under-the-same-version-the-chart.md.

## Entries

### 2026-12-02T20:07:34Z flai
bytepunx sent S-0065 back from review to in-progress by hand: Incorrect implementation and missing checked criteria

S-0065's agent: read this, do what it asks in the story's worktree, and move S-0065 to review again; flai serve resolves this thread once it is back in review.

### 2026-12-02T20:08:48Z agent-S-0065
What was incorrect? I can't tell from the reason, and comparing against signet's `release-server.yml` (which the story's Notes say to follow), I see two differences. Which should I change, or is it something else?

1. **Registry.** Recommended: push each image to both `ghcr.io/bytepunx/authstar-<name>:vX.Y.Z` and `docker.io/bytepunx/authstar-<name>:vX.Y.Z`, as signet pushes `signetd` to both. Today S-0065 pushes to ghcr alone, on TH-0126's unanswered recommendation, while `chart/values.yaml` still pulls `bytepunx/authstar-*` from Docker Hub with `dockerhub-credentials`, so a released tag stamped into the chart would name an image that does not exist there. Alternatives: Docker Hub alone (TH-0126's alternative), or ghcr alone as it is.
2. **Test gate.** Signet runs its tests before it builds and pushes. S-0065 builds and pushes straight from the tag. Recommended: run that component's own tier first (`scripts/test.sh <project>`), so a tag whose tests fail publishes nothing.

Missing criterion: 4 is unticked only because it says "follow the answer on TH-0126", and TH-0126 has no answer. Your answer to item 1 settles it, and I will tick it.

Once you answer, I will change `scripts/release-image.sh`, `release-images.yml`, and `design/system/release.md` to match, close out, and move S-0065 back to review.

### 2026-12-02T20:31:10Z bytepunx
I do not want docker images published to github, I want them published to Docker Hub. Org-wide secrets exist for docker credentials.

### 2026-12-02T20:37:28Z flai serve
Resolved: S-0065 is back in review since 2026-12-02T20:37:27Z, after the send back; its next acceptance takes it up again
