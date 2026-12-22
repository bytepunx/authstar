---
id: T-0552
type: task
nature: feature
title: clients/java is a sub-project with a test tier in a pinned Maven image, and CI builds it on its minimum Java and the latest LTS
status: done
parent: S-0134
owner: bytepunx
created: 2026-12-16T06:03:01Z
updated: 2026-12-22T09:02:03Z
transitions:
  - to: ready
    at: 2026-12-22T08:53:22Z
    by: agent-S-0134
  - to: in-progress
    at: 2026-12-22T08:53:22Z
    by: agent-S-0134
  - to: done
    at: 2026-12-22T09:02:03Z
    by: agent-S-0134
stream: S-0134
tags: [clients, java, ci, testing]
touches: [system-flow.yaml, scripts/test.sh, ".github/workflows/ci.yml", docs/contributors/index.md, scripts/README.md, clients/java/README.md]
usage:
  source: log
  seconds: 521
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 13508
      cache_read: 3229929
      cache_write: 41057
      cost: 1.1922
---
# T-0552 clients/java is a sub-project with a test tier in a pinned Maven image, and CI builds it on its minimum Java and the latest LTS

## Work

Add `clients/java` as a sub-project of kind `java` with `flai subproject add`, and a test tier in `system-flow.yaml` that runs `scripts/test.sh clients/java` on `clients/java/**` and `clients/conformance/**`. In `scripts/test.sh`, add `clients/java` to the known projects and a branch that runs `mvn --batch-mode verify` through `scripts/run-in-image.sh` in a Maven image with the minimum JDK, pinned by tag, so the host needs no JDK. Add a CI job to `.github/workflows/ci.yml`, started by changes under `clients/java` or `clients/conformance`, that runs the same on the minimum Java and the latest LTS. Say in `docs/contributors/index.md` that `make test` covers it and needs Docker.

It waits for T-0550, so the tier has a build to run. It shares no path with the key-source or filter tasks, so the three run together.

## Done when

- `flai test clients/java/core/pom.xml` runs the tier and passes.
- `flai check --strict` passes.

## Notes
