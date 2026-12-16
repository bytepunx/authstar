---
id: T-0525
type: task
nature: feature
title: The four new npm packages are release-please components and sub-projects with Trusted Publishing workflows, and the operator's npm step is documented
status: backlog
parent: S-0130
owner: bytepunx
created: 2026-12-16T05:58:48Z
updated: 2026-12-16T05:58:48Z
transitions: []
stream: S-0130
tags: [clients, typescript, release, ci]
touches: [clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-express.yml", ".github/workflows/publish-hono.yml", ".github/workflows/publish-koa.yml", ".github/workflows/publish-nestjs.yml", docs/operators/index.md, system-flow.yaml]
after: [T-0524]
---
# T-0525 The four new npm packages are release-please components and sub-projects with Trusted Publishing workflows, and the operator's npm step is documented

## Work

Add `typescript/express`, `typescript/hono`, `typescript/koa`, and `typescript/nestjs` to `clients/release-please-config.json` as node components, and to `clients/.release-please-manifest.json` at their first version, `0.1.0`. Write one publish workflow per package, copied from `.github/workflows/publish-fastify.yml`: on the component's tag, build, test, and `npm publish --access public` through Trusted Publishing, with no token. Add each package as a sub-project in `system-flow.yaml` with `flai subproject add`, as `core` and `fastify` are.

In `docs/operators/index.md`, list registering each package's Trusted Publisher on npmjs.com, against `bytepunx/authstar` and its workflow file, as the operator's one-time step before the first publish (D-0006).

It waits for T-0524, the last package: the components and workflows name all four.

## Done when

- `flai check --strict` passes with the four sub-projects.
- Each workflow differs from `publish-fastify.yml` only in its package, tag, and directory.
- The operators guide names the four packages and the step.

## Notes
