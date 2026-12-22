---
id: T-0556
type: task
nature: feature
title: clients/README.md and the developers guide show a Java upstream with the filter and the starter, and tech-stack.md records the build's dependencies
status: done
parent: S-0134
owner: bytepunx
created: 2026-12-16T06:03:25Z
updated: 2026-12-22T09:24:53Z
transitions:
  - to: ready
    at: 2026-12-22T09:19:05Z
    by: agent-S-0134
  - to: in-progress
    at: 2026-12-22T09:19:05Z
    by: agent-S-0134
  - to: done
    at: 2026-12-22T09:24:53Z
    by: agent-S-0134
stream: S-0134
tags: [clients, java, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, clients/java/README.md]
after: [T-0554]
usage:
  source: log
  seconds: 348
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 53
      output: 26742
      cache_read: 5486364
      cache_write: 78787
      cost: 2.1518
---
# T-0556 clients/README.md and the developers guide show a Java upstream with the filter and the starter, and tech-stack.md records the build's dependencies

## Work

In `clients/README.md`, add `java/` to the layout and a Java section, as the Rust section is written: the three artifacts, the key sources, the filter and the starter with an example each, and how a degraded token reaches the handler. In `docs/developers/index.md`, add "Java upstreams": the Maven and Gradle coordinates and the minimum Java. Record the build's dependencies in `design/tech/tech-stack.md` and name Java in the `clients` row of `design/system/overview.md`.

It waits for T-0554, so the examples match the code. It shares no path with the release task, so the two run together.

## Done when

- Each example matches code the tests compile.
- `flai check --strict` and the markdown tier pass.

## Notes
