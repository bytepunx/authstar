---
id: I-0111
title: A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-12-16T09:27:43Z
last_reported: 2026-12-16T09:27:43Z
updated: 2026-12-18T17:29:29Z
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
Closed 2026-12-18T17:29:29Z: S-0139 fixed it: @bytepunx/authstar-core exports isAuthstarJwtError, which recognises an AuthstarJwtError from any copy of core by a Symbol.for brand or, for core 2.1.0's unbranded class, by its name and a known reason; AuthstarJwtError's Symbol.hasInstance and core's verify use it, and fastify, express, hono, koa, and nestjs map errors with it, so a key provider's AuthstarJwtError from the published core is answered 503 key-resolution-failed. clients/README.md drops the import-from-the-framework-package workaround.
