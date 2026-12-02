---
id: S-0065
type: story
nature: feature
title: A component tag publishes that service's image under the same version, the chart's hook image included
status: done
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:38:36Z
updated: 2026-12-02T21:12:37Z
transitions:
  - to: ready
    at: 2026-12-02T18:54:47Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-02T18:54:51Z
    by: agent-S-0065
  - to: review
    at: 2026-12-02T19:16:00Z
    by: agent-S-0065
  - to: in-progress
    at: 2026-12-02T20:07:34Z
    by: bytepunx
  - to: review
    at: 2026-12-02T20:37:27Z
    by: agent-S-0065
  - to: done
    at: 2026-12-02T21:12:37Z
    by: bytepunx
blocked:
  - from: 2026-12-02T20:09:01Z
    until: 2026-12-02T20:31:10Z
    reason: awaiting the operator on TH-0131
tags: [ci]
topics: [release, ci]
touches: [".github/workflows/release-images.yml", scripts/release-image.sh, scripts/release-image.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, design/system/release.md, design/system/README.md, design/system/overview.md, ".github/workflows/ci.yml"]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1743
  priced_by: harness
  turns:
    - day: 2026-12-02
      ceremony: 3
      test_runs: 4
      hand_edits: 5
      work: 125
  models:
    - model: claude-opus-5-5
      input: 288
      output: 51247
      cache_read: 26030947
      cache_write: 267186
      cost: 8.3698
  strategic:
    - kind: orchestrator
      seconds: 95
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 61
          output: 382
          cache_read: 1862067
          cache_write: 231024
          cost: 2.2274
cost_of_delay:
  value: 31.03
  by: planner-E-0007
  at: 2026-11-29T13:42:29Z
forecast:
  duration: 45m
  delivery: 2026-12-02T20:27:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, with nothing ahead of it."
  by: flai
  at: 2026-12-02T18:54:30Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:53:49Z
---
# S-0065 A component tag publishes that service's image under the same version, the chart's hook image included

## Goal

A tag `<name>/vX.Y.Z`, as `flai release --pending` makes it, builds and publishes that component's image as `<registry>/authstar-<name>:vX.Y.Z`, for each of the eight services and the chart's hook (`hook/v*` publishes `authstar-chart-hook`). Today `ci.yml` pushes only `:latest` and `:sha` on main, and the hook image is never published, so nothing a consumer can pin exists.

## Acceptance criteria
- [x] `.github/workflows/release-images.yml` runs on a push of a tag matching `*/v*` and, for a tag naming one of chronicle, herald, keep, lookout, portcullis, steward, tower, web, or hook, builds that component's Dockerfile and pushes the image tagged with the tag's version (`v0.2.0` for `tower/v0.2.0`), on the same platforms `ci.yml` builds (portcullis amd64 only)
- [x] A tag naming any other component (`integration/v*`, `typescript/v*`, `core-v*`) publishes nothing and the workflow ends green
- [x] `scripts/release-image.sh <tag>` maps a tag to its component, Dockerfile, context, image name, version, and platforms, and its test, `scripts/release-image.test.sh`, run by `scripts/test.sh scripts`, covers every service, the hook, a tag it ignores, and a malformed tag
- [x] The image registry and name follow the answer on TH-0126 (recommended: `ghcr.io/bytepunx/authstar-<name>`, pushed with `GITHUB_TOKEN`), and a re-run of the workflow for a tag pushes that tag's image again and changes no other tag
- [x] `design/system/release.md` says which tag publishes which artifact, under which name and version, and `design/system/README.md` and `overview.md` link it

## Tasks
- T-0285 scripts/release-image.sh maps a component tag to its Dockerfile, image, version, and platforms, with its test in the scripts tier
- T-0286 .github/workflows/release-images.yml builds and pushes the image a component tag names, proven with act or a dry run
- T-0287 design/system/release.md says which tag publishes which image under which name and version, linked from the design index and overview
- T-0328 Release images publish to Docker Hub, not ghcr, as TH-0131 answers

## Notes

- Follow signet's `release-server.yml` (`ghcr.io/bytepunx/signetd:vX.Y.Z` on a `server/v*` tag) for its shape: tag filter, metadata, build-push, login.
- `ci.yml`'s `:latest`/`:sha` push on main stays as it is: the static harness and kluster's `authstar` profile still pull `:latest` (E-0007 thread TH-0126, item 2).
- Verifying that a real tag publishes needs the forge and the registry; the story can prove the workflow with the script's tests and an `act` or dry-run of the workflow, and leaves the first real tag to the operator's next publish.
- Criterion 4 (registry): TH-0126 answered ghcr at 20:14 on 2026-12-02. Then bytepunx, sending S-0065 back on TH-0131 at 20:31, answered: "I do not want docker images published to github, I want them published to Docker Hub. Org-wide secrets exist for docker credentials." The later answer wins. T-0328 publishes `docker.io/bytepunx/authstar-<name>:vX.Y.Z`, the hook as `authstar-chart-hook`, logged in with `DOCKERHUB_USERNAME`/`DOCKERHUB_TOKEN`. Nothing goes to ghcr. The criterion's "recommended: ghcr" no longer holds.
- The workflow tags only the tag's version, so a re-run pushes that tag again and changes no other tag. That is read from the workflow, not seen on Docker Hub; the first real tag on publish shows it.
- Criteria 1 and 2 were proven here without the forge, as T-0286's Notes say: `actionlint`, the map step run for `tower/v0.0.10`, `hook/v0.1.0`, `integration/v0.1.0`, and `tower/v0.1`, and a local build of the hook image. No ghcr push was run.

### Planning

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `.github/workflows/release-images.yml` | design (E-0007 outcome) | The new tag-triggered workflow (criteria 1, 2, 4) |
| `scripts/release-image.sh`, `scripts/release-image.test.sh` | layout | Tag-to-image mapping kept in a script, as `tooling.md` asks, with its test (criterion 3) |
| `scripts/test.sh` | layout | Runs the new test in the `scripts` tier |
| `system-flow.yaml` | layout | The `scripts` tier's `paths` name each script it covers |
| `scripts/README.md` | layout | A row for the new script |
| `design/system/release.md` | design (criterion 5) | New design document: which tag publishes what; S-0067 extends it |
| `design/system/README.md`, `design/system/overview.md` | design (criterion 5) | Index and link the new document |

`flai touches suggest` lists only broad co-changes (`integration/README.md`, docs indexes, conventions), from template migrations that touched everything; none is changed by this story, so none was taken. `ci.yml` is left out: its main-branch push stays (TH-0126, item 2). No folder touch, no `after`: this story reads no other story's output.

Forecast: `flai forecast` gave 36m (154 s per unit of size over 5 done feature stories, size 14). Raised to 45m: a workflow cannot be run here against the forge, so the story proves it with `act` or a dry-run in addition to the script's tests. Delivery 2026-11-29T16:07:00Z is flai's, moved by the 9m added.

Cost of delay: `flai cod` gives 31.03 USD a week, this story's share (45m of 14h30m) of E-0007's 600 USD a week, from the operator's input of 4h lost a week at 150 USD an hour. It stands: the epic's value is spread over its stories by forecast, and this story alone delivers nothing a consumer installs until S-0067 packages the chart.
- 2026-12-02T20:07:34Z: moved to in-progress: Incorrect implementation and missing checked criteria
