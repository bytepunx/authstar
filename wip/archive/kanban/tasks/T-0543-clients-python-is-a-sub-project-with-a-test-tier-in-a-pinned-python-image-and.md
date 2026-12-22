---
id: T-0543
type: task
nature: feature
title: clients/python is a sub-project with a test tier in a pinned Python image, and CI runs it on its minimum and the latest Python
status: done
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:01:17Z
updated: 2026-12-22T08:56:44Z
transitions:
  - to: ready
    at: 2026-12-22T08:51:39Z
    by: agent-S-0133
  - to: in-progress
    at: 2026-12-22T08:51:40Z
    by: agent-S-0133
  - to: done
    at: 2026-12-22T08:56:44Z
    by: agent-S-0133
stream: S-0133
tags: [clients, python, ci, testing]
touches: [system-flow.yaml, scripts/test.sh, ".github/workflows/ci.yml", docs/contributors/index.md, scripts/README.md]
usage:
  source: log
  seconds: 304
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 18
      output: 6800
      cache_read: 2219214
      cache_write: 22211
      cost: 0.7312
---
# T-0543 clients/python is a sub-project with a test tier in a pinned Python image, and CI runs it on its minimum and the latest Python

## Work

Add `clients/python` as a sub-project of kind `python` with `flai subproject add`, and a test tier in `system-flow.yaml` that runs `scripts/test.sh clients/python` on `clients/python/**` and `clients/conformance/**`. In `scripts/test.sh`, add `clients/python` to the known projects and a branch that installs the package with its dev group and every extra and runs the tests, the type check, and the lint through `scripts/run-in-image.sh` in a Python image pinned by tag. Add a CI job to `.github/workflows/ci.yml`, started by changes under `clients/python` or `clients/conformance`, that runs the same on the minimum Python and the latest. Say in `docs/contributors/index.md` that `make test` covers it and needs Docker.

It waits for T-0540, so the tier has a package to run. It shares no path with T-0542, so the two run together.

## Done when

- `flai test clients/python/src/authstar_client/verify.py` runs the tier and passes.
- `flai check --strict` passes.

## Notes
