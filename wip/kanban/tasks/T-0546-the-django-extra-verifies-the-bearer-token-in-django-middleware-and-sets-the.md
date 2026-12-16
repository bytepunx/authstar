---
id: T-0546
type: task
nature: feature
title: The django extra verifies the Bearer token in Django middleware and sets the claims on the request
status: backlog
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:01:35Z
updated: 2026-12-16T06:01:50Z
transitions: []
stream: S-0133
tags: [clients, python, django]
touches: [clients/python/src/authstar_client/django.py, clients/python/tests/test_django.py, clients/python/pyproject.toml]
after: [T-0545]
---
# T-0546 The django extra verifies the Bearer token in Django middleware and sets the claims on the request

## Work

Add a `django` extra. Write `authstar_client.django`: a middleware, configured from Django settings (the key source and the expected tenant, or the per-tenant mode), that verifies the Bearer token with the synchronous key path, sets the claims on `request.authstar`, and answers with the status `AuthstarJwtError` carries. It supports Django's async views as well. Test it with Django's test client and minimal settings for each case the story's third criterion lists.

It waits for T-0545, which changes `pyproject.toml` before it.

## Done when

- The tests, the type check, and the lint pass with the extra installed.

## Notes
