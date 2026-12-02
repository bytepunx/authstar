---
id: T-0320
type: task
nature: feature
title: docs/operators/index.md, docs/README.md, README.md, and chart/README.md link the install guide
status: backlog
parent: S-0073
owner: bytepunx
created: 2026-11-29T13:49:13Z
updated: 2026-11-29T13:49:13Z
transitions: []
stream: S-0073
tags: [docs]
touches: [docs/operators/index.md, docs/README.md, README.md, chart/README.md]
after: [T-0317]
---
# T-0320 docs/operators/index.md, docs/README.md, README.md, and chart/README.md link the install guide

## Work

Link `docs/operators/install.md` from `docs/operators/index.md` (with its settings indexed there, as `documentation.md` asks), `docs/README.md`, the repository's `README.md`, and `chart/README.md`, and remove any line left in `chart/README.md` calling publishing a follow-up. It waits for the guide's file to exist and runs beside the install section.

## Done when

- The four files link the guide by relative path, and the markdown lint passes on each

## Notes
