---
id: I-0111
title: A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core
class: defect
status: open
count: 1
cost: 10m
first_reported: 2026-12-16T09:27:43Z
last_reported: 2026-12-16T09:27:43Z
updated: 2026-12-17T03:26:57Z
---

# I-0111 A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core

## Description
A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core

## Instances

### 2026-12-16T09:27:43Z
Story: S-0130.
T-0524 found it while testing @bytepunx/authstar-nestjs against its built dist. Every framework package (fastify, express, hono, koa, nestjs) bundles core with tsup's noExternal, so its AuthstarJwtError is another class than @bytepunx/authstar-core's. The packages map an error to its reason with instanceof, so a getKeyForRequest that throws the standalone core's AuthstarJwtError('key-resolution-failed') is answered 401 malformed instead of 503. S-0130 documents the workaround in clients/README.md (import the key providers and AuthstarJwtError from the framework package). A fix would recognise the error by a brand or name and reason rather than instanceof, in core, and release every framework package.

## Remediation

Story S-0139 remediates this issue, created from it at 2026-12-17T03:26:57Z.
