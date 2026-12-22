---
id: T-0540
type: task
nature: feature
title: The Python package verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
status: done
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:01:06Z
updated: 2026-12-22T08:57:48Z
transitions:
  - to: ready
    at: 2026-12-22T08:51:39Z
    by: agent-S-0133
  - to: in-progress
    at: 2026-12-22T08:51:39Z
    by: agent-S-0133
  - to: done
    at: 2026-12-22T08:57:48Z
    by: agent-S-0133
stream: S-0133
tags: [clients, python]
touches: [clients/python/pyproject.toml, clients/python/uv.lock, clients/python/.gitignore, clients/python/src/authstar_client/__init__.py, clients/python/src/authstar_client/py.typed, clients/python/src/authstar_client/claims.py, clients/python/src/authstar_client/errors.py, clients/python/src/authstar_client/verify.py, clients/python/src/authstar_client/keys.py, clients/python/tests/test_verify.py, clients/python/tests/test_conformance.py]
usage:
  source: log
  seconds: 369
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 38
      output: 14186
      cache_read: 4629927
      cache_write: 46338
      cost: 1.5254
---
# T-0540 The Python package verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector

## Work

Create the package at `clients/python` with a `pyproject.toml` (distribution `authstar-client`, a `src` layout, the oldest Python release still supported upstream as its minimum, and the test, type-check, and lint tools as a dev dependency group). Choose a maintained JWT library with ES256 and JWKS support, and say why in the module's docstring.

Write the typed claims, an `AuthstarJwtError` with the contract's reason code and the HTTP status the contract gives it (401, or 503 for `key-resolution-failed`), so every framework integration answers the same without importing another's extra; a key-source protocol; static keys from a JWKS document; and `verify_internal_jwt(token, keys, expected_tenant, *, now=None)`. Follow `clients/conformance/README.md` rule by rule. Test the cases in `tests/test_verify.py`, and in `tests/test_conformance.py` read `../conformance/jwks.json` and `vectors.json` and check every vector.

This task waits for none: it is the package's first.

## Done when

- The tests, the type check in strict mode, and the lint pass in `clients/python`, every vector included.
- A degraded token returns claims and raises nothing.

## Notes
