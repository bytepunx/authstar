---
id: S-0133
type: story
nature: feature
title: A Python package verifies the internal JWT, with Starlette and FastAPI, Django, and Flask integrations as extras, and publishes to PyPI
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T06:00:59Z
updated: 2026-12-22T09:50:58Z
transitions:
  - to: ready
    at: 2026-12-22T08:47:21Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-22T08:49:12Z
    by: agent-S-0133
  - to: review
    at: 2026-12-22T09:44:08Z
    by: agent-S-0133
  - to: validate
    at: 2026-12-22T09:45:18Z
    by: flai
  - to: done
    at: 2026-12-22T09:50:58Z
    by: bytepunx
tags: [clients, python]
topics: [jwt, documentation, release, python]
touches: [clients/python, clients/python/pyproject.toml, clients/python/src/authstar_client/__init__.py, clients/python/src/authstar_client/py.typed, clients/python/src/authstar_client/claims.py, clients/python/src/authstar_client/errors.py, clients/python/src/authstar_client/verify.py, clients/python/src/authstar_client/keys.py, clients/python/src/authstar_client/jwks.py, clients/python/src/authstar_client/tenant.py, clients/python/src/authstar_client/starlette.py, clients/python/src/authstar_client/django.py, clients/python/src/authstar_client/flask.py, clients/python/tests/test_verify.py, clients/python/tests/test_conformance.py, clients/python/tests/test_jwks.py, clients/python/tests/test_tenant.py, clients/python/tests/test_starlette.py, clients/python/tests/test_django.py, clients/python/tests/test_flask.py, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-python.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md]
after: [S-0127]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3310
  priced_by: harness
  turns:
    - day: 2026-12-22
      ceremony: 9
      work: 105
  subagents:
    - type: fork
      runs: 8
      calls: 97
      cost: 8.4015
      last: 2026-12-22T09:15:12Z
    - type: verifier
      runs: 1
      calls: 9
      cost: 0.3198
      last: 2026-12-22T09:34:54Z
  models:
    - model: claude-opus-5-5
      input: 468
      output: 175691
      cache_read: 57340517
      cache_write: 573886
      cost: 18.8917
    - model: claude-sonnet-5-5
      input: 20
      output: 7715
      cache_read: 488618
      cache_write: 77489
      cost: 0.3198
  strategic:
    - kind: orchestrator
      seconds: 29
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 11
          output: 110
          cache_read: 428433
          cache_write: 106119
          cost: 0.5825
cost_of_delay:
  value: 59.76
  by: planner-E-0008
  at: 2026-12-16T06:10:31Z
forecast:
  duration: 2h
  delivery: 2026-12-22T16:30:00Z
  basis: "Its own forecast of 2h; 7th in the pull order with an in-progress limit of 2, behind S-0137, S-0110, S-0114, S-0123, S-0126, S-0128 and S-0129."
  by: flai
  at: 2026-12-22T08:29:04Z
finalized:
  by: bytepunx
  at: 2026-12-22T08:47:19Z
---
# S-0133 A Python package verifies the internal JWT, with Starlette and FastAPI, Django, and Flask integrations as extras, and publishes to PyPI

## Goal

A Python application behind portcullis verifies the internal JWT with a package from this repository instead of hand-rolling it. `clients/` has no Python directory yet. The package lives at `clients/python`, distributed as `authstar-client` and imported as `authstar_client`: one published package with each framework integration an optional extra, as `clients/README.md` says for Python.

It keeps the contract in `clients/conformance/README.md` and passes every vector there. Starlette's ASGI middleware covers FastAPI and every Starlette-based framework; Django and Flask, the other two most used Python web frameworks, get their own.

## Acceptance criteria

- [x] The package verifies an internal JWT as the contract says, returns typed claims (a dataclass or similar, with type hints and `py.typed`) with `enrichment_status` as a value, `roles` and `permissions` apart, and an `email` helper, refuses with the contract's reason codes, and passes every vector in `clients/conformance` at the vector's time
- [x] It offers the contract's three key sources, a fixed JWKS URL, the per-tenant source with a resolver the caller gives, and static keys, each usable from synchronous and asynchronous code
- [x] The `starlette` extra gives an ASGI middleware and a FastAPI dependency, the `django` extra a Django middleware, and the `flask` extra a Flask extension; each puts the claims where its framework's handlers read them and answers as the contract says, and each is tested for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade where its framework serves one
- [x] `clients/python` is a sub-project in `system-flow.yaml` with a test tier that runs its tests, type check, and lint through `scripts/run-in-image.sh` in a pinned Python image, and CI runs them on the package's declared minimum Python and the latest
- [x] It is a release-please component with a publish workflow that publishes to PyPI through Trusted Publishing on its tag; registering the trusted publisher on PyPI is listed in `docs/operators/index.md` as the operator's step
- [x] `clients/README.md` and `docs/developers/index.md` show a Python upstream verifying the token with each integration, `design/tech/tech-stack.md` records each dependency, and `design/system/overview.md`'s `clients` row names Python

## Tasks
- T-0540 The Python package verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
- T-0542 The Python package fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS, from sync and async code
- T-0543 clients/python is a sub-project with a test tier in a pinned Python image, and CI runs it on its minimum and the latest Python
- T-0545 The starlette extra verifies the Bearer token in ASGI middleware and a FastAPI dependency
- T-0546 The django extra verifies the Bearer token in Django middleware and sets the claims on the request
- T-0547 The flask extra verifies the Bearer token in a Flask extension and sets the claims on flask.g
- T-0548 The Python package is a release-please component that a workflow publishes to PyPI through Trusted Publishing on its tag
- T-0549 clients/README.md and the developers guide show a Python upstream with each integration, and tech-stack.md records the package's dependencies

## Notes

Drafted by the planner for E-0008. The distribution name `authstar-client` is the planner's recommendation on the plan's thread; the agent checks it is free on PyPI before the first publish.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0540 | The package, its claims, errors with their HTTP status, and verification against static keys |
| 2 | T-0542, T-0543 | Key sources and the tier build on T-0540; no path in common |
| 3 | T-0545 | Starlette and FastAPI; after T-0542 for its async key path and `pyproject.toml` |
| 4 | T-0546 | Django; after T-0545 for `pyproject.toml` |
| 5 | T-0547 | Flask; after T-0546 for `pyproject.toml` |
| 6 | T-0548, T-0549 | Release and docs, once the package is whole; no path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/python` (folder) | layout: a new directory. Kept as a folder touch because the agent may add files there, such as a lock file or fixtures, that no task can name yet; no other open story touches below it |
| `clients/python/pyproject.toml`, `src/authstar_client/*.py`, `py.typed`, `tests/*.py` | design: `clients/README.md` § Core (one package, extras); criteria 1 to 3 |
| `system-flow.yaml`, `scripts/test.sh`, `.github/workflows/ci.yml`, `docs/contributors/index.md` | layout: how S-0054 added the Rust crate's tier; criterion 4 |
| `scripts/README.md` | co-change (20%): it describes what `scripts/test.sh` runs |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-python.yml`, `docs/operators/index.md` | criterion 5 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, `design/system/overview.md` | criterion 6 |

`flai touches suggest` also listed `integration/README.md`, `chart/README.md`, `portcullis/TESTING.md`, and the TypeScript packages' files. This story changes none of them.

`after`: S-0127. This story reads S-0127's contract (`clients/conformance/README.md`), its vectors (`clients/conformance/vectors.json` and `jwks.json`), and `scripts/run-in-image.sh`, which its tier runs.

Figures:

- Forecast: `flai forecast` gave 1h13m, the median 114 s per unit of size over 12 done large feature stories, times size 38. Raised to 2h. It starts a language new to the repository, its tier runs in Docker with cold pulls and installs, and its key sources need a synchronous and an asynchronous path that three frameworks each test. The delivery is flai's play-out with the 47 minutes added.
- Cost of delay: 59.76 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
- 2026-12-22T09:45:18Z: moved to validate: approved by bytepunx at 2026-12-22T09:45:13Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
