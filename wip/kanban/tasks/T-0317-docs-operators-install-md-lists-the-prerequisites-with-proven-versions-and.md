---
id: T-0317
type: task
nature: feature
title: docs/operators/install.md lists the prerequisites with proven versions and readiness checks, and walks signet's bootstrap for a project
status: backlog
parent: S-0073
owner: bytepunx
created: 2026-11-29T13:48:58Z
updated: 2026-11-29T13:48:58Z
transitions: []
stream: S-0073
tags: [docs]
touches: [docs/operators/install.md]
---
# T-0317 docs/operators/install.md lists the prerequisites with proven versions and readiness checks, and walks signet's bootstrap for a project

## Work

Write `docs/operators/install.md` (front matter, audience operators) with its prerequisites and signet sections: for SPIRE, signet (from `oci://ghcr.io/bytepunx/charts/signet` at a pinned version), Postgres, RabbitMQ (the vhost and users S-0070's ADR names), ClickHouse, and an identity provider, the version proven with and a command that shows each ready; then signet's bootstrap for a project: unseal, the admin token, the operator token the hook reads, the Secret that holds it, and the project's signet namespace, linking signet's own documentation for each step rather than copying it. Run each command against a kluster cluster in a fresh namespace, and mark any that could not be run, with the reason. It waits for nothing in this story.

## Done when

- The two sections cover story criteria 1 and 2, every command marked run or not run
- The markdown lint passes on the file

## Notes
