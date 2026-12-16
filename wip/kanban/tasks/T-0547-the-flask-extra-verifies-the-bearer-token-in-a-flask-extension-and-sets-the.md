---
id: T-0547
type: task
nature: feature
title: The flask extra verifies the Bearer token in a Flask extension and sets the claims on flask.g
status: backlog
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:01:56Z
updated: 2026-12-16T06:01:56Z
transitions: []
stream: S-0133
tags: [clients, python, flask]
touches: [clients/python/src/authstar_client/flask.py, clients/python/tests/test_flask.py, clients/python/pyproject.toml]
after: [T-0546]
---
# T-0547 The flask extra verifies the Bearer token in a Flask extension and sets the claims on flask.g

## Work

Add a `flask` extra. Write `authstar_client.flask`: an extension with the `init_app` pattern that verifies the Bearer token before each request with the synchronous key path, sets the claims on `flask.g`, and answers with the status `AuthstarJwtError` carries; and a decorator for views that opt in, for an application that protects only some routes. Test it with Flask's test client for each case the story's third criterion lists.

It waits for T-0546, which changes `pyproject.toml` before it.

## Done when

- The tests, the type check, and the lint pass with the extra installed.

## Notes
