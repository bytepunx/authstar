---
id: T-0409
type: task
nature: remediation
title: State keep's tenant rule in its permission design and close I-0005
status: backlog
parent: S-0095
owner: bytepunx
created: 2026-12-06T07:26:20Z
updated: 2026-12-06T07:26:20Z
transitions: []
stream: S-0095
tags: [keep, docs]
touches: [design/stories/keep/007-permission-enforcement-middleware.md, design/issues/I-0005-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md]
after: [T-0408]
---
# T-0409 State keep's tenant rule in its permission design and close I-0005

## Work

In `design/stories/keep/007-permission-enforcement-middleware.md`, state the rule T-0408 built: keep refuses with 403 a token whose protected-header `tenant` is not the route's `:tenantSlug`, before any grant, membership, or self-action check. Name the routes it covers and the two it leaves out, `POST /tenants/:tenantSlug/usage-records` and the webhook route, and why. Link ADR-0089 and chronicle's same check. Bump `updated`.

Then close the issue with `flai issue close I-0005 --reason "<what fixed it>"`. The reason names the helper in `keep/src/lib/permissions.ts`, the routes it guards, `keep/spec/behavior/token-tenant.spec.ts`, and T-0407's answer on portcullis's routing.

Waits for T-0408: the design states what it built, and the issue closes only once the fix passes.

## Done when

- The design document states the tenant rule, its scope, and its two exclusions.
- `flai issue close I-0005` has run, and the issue's reason names the fix and its spec.
- `flai check --strict` is clean on both files.

## Notes
