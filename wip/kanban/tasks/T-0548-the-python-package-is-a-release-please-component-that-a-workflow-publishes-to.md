---
id: T-0548
type: task
nature: feature
title: The Python package is a release-please component that a workflow publishes to PyPI through Trusted Publishing on its tag
status: backlog
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:02:05Z
updated: 2026-12-16T06:02:05Z
transitions: []
stream: S-0133
tags: [clients, python, release, ci]
touches: [clients/python/pyproject.toml, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-python.yml", docs/operators/index.md]
after: [T-0547]
---
# T-0548 The Python package is a release-please component that a workflow publishes to PyPI through Trusted Publishing on its tag

## Work

Give `pyproject.toml` the metadata PyPI shows (description, license, URLs, classifiers, the readme). Add `python` to `clients/release-please-config.json` as a `python` component and to the manifest at `0.1.0`. Write `.github/workflows/publish-python.yml`: on the component's tag, test, build the sdist and wheel, and publish them with PyPI Trusted Publishing, with no token. In `docs/operators/index.md`, list registering the trusted publisher on PyPI, a pending publisher for a first release, as the operator's one-time step. Check that `authstar-client` is free on PyPI; if it is taken, ask on the story's thread before going on.

It waits for T-0547, the last code change, and changes `pyproject.toml` after it.

## Done when

- Building the package gives a wheel and an sdist that install and import in a clean environment.
- The operators guide names the package and the step.

## Notes
