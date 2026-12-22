---
id: T-0545
type: task
nature: feature
title: The starlette extra verifies the Bearer token in ASGI middleware and a FastAPI dependency
status: done
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:01:28Z
updated: 2026-12-22T09:07:57Z
transitions:
  - to: ready
    at: 2026-12-22T09:04:14Z
    by: agent-S-0133
  - to: in-progress
    at: 2026-12-22T09:04:14Z
    by: agent-S-0133
  - to: done
    at: 2026-12-22T09:07:57Z
    by: agent-S-0133
stream: S-0133
tags: [clients, python, fastapi]
touches: [clients/python/src/authstar_client/starlette.py, clients/python/tests/test_starlette.py, clients/python/pyproject.toml, clients/python/uv.lock]
after: [T-0542]
usage:
  source: log
  seconds: 223
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 40
      output: 14911
      cache_read: 4866619
      cache_write: 48707
      cost: 1.6034
---
# T-0545 The starlette extra verifies the Bearer token in ASGI middleware and a FastAPI dependency

## Work

Add a `starlette` extra. Write `authstar_client.starlette`: a pure ASGI middleware that verifies the `Authorization: Bearer` token on HTTP and WebSocket scopes with the asynchronous key path, puts the claims on the scope's state, and answers with the status `AuthstarJwtError` carries (401 with `WWW-Authenticate: Bearer`, or 503), closing a refused WebSocket handshake before it is accepted; and a FastAPI dependency that hands the claims to a route. A degraded token reaches the handler. Test both with Starlette's and FastAPI's test clients for each case the story's third criterion lists.

It waits for T-0542, whose asynchronous key path it uses and which changes `pyproject.toml` before it.

## Done when

- The tests, the type check, and the lint pass with the extra installed.
- Importing `authstar_client` without the extra installed still works.

## Notes
