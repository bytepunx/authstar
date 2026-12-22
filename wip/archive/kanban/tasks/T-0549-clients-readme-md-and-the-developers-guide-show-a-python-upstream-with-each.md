---
id: T-0549
type: task
nature: feature
title: clients/README.md and the developers guide show a Python upstream with each integration, and tech-stack.md records the package's dependencies
status: done
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:02:09Z
updated: 2026-12-22T09:19:50Z
transitions:
  - to: ready
    at: 2026-12-22T09:14:37Z
    by: agent-S-0133
  - to: in-progress
    at: 2026-12-22T09:14:37Z
    by: agent-S-0133
  - to: done
    at: 2026-12-22T09:19:50Z
    by: agent-S-0133
stream: S-0133
tags: [clients, python, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, clients/python/tests/test_examples.py]
after: [T-0547]
usage:
  source: log
  seconds: 313
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 46
      output: 17163
      cache_read: 5601643
      cache_write: 56063
      cost: 1.8455
---
# T-0549 clients/README.md and the developers guide show a Python upstream with each integration, and tech-stack.md records the package's dependencies

## Work

In `clients/README.md`, add `python/` to the layout and a Python section, as the Rust section is written: the key sources, each extra with an example, and how a degraded token reaches the handler. In `docs/developers/index.md`, add "Python upstreams": `pip install "authstar-client[fastapi]"` and the like, and the minimum Python. Record the package's dependencies in `design/tech/tech-stack.md` and name Python in the `clients` row of `design/system/overview.md`.

It waits for T-0547, so the examples match the code. It shares no path with the release task, so the two run together.

## Done when

- Each example runs against the package, as a doctest or a test.
- `flai check --strict` and the markdown tier pass.

## Notes
