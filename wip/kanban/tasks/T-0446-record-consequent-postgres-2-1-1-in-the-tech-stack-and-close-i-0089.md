---
id: T-0446
type: task
nature: remediation
title: Record consequent-postgres 2.1.1 in the tech stack and close I-0089
status: backlog
parent: S-0111
owner: bytepunx
created: 2026-12-09T00:17:23Z
updated: 2026-12-09T00:17:29Z
transitions: []
stream: S-0111
tags: [keep, tower, herald]
touches: [design/tech/tech-stack.md, design/issues/I-0089-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md, design/issues/summary.md]
after: [T-0445]
---
# T-0446 Record consequent-postgres 2.1.1 in the tech stack and close I-0089

## Work

- Waits for T-0445: the issue closes only once that task has shown the reproducing case fails against 2.1.0 and passes against the patched release, and its reason names that case. T-0445 waits for T-0443, so the version is installed by then.
- In `design/tech/tech-stack.md`, under "tower, keep, herald (Node — event-sourced services)", change the range tower, keep, and herald ask for to the patched release, and say in one or two sentences why: 2.1.0 released a client to the pool without its error after a failed query, so the pool could hand out a connection Postgres had already dropped (I-0089); the release passes the error, and pg-pool destroys that client. Bump the file's `updated`.
- Close I-0089 with `flai issue close I-0089 --reason`, naming the release that fixed it and the spec case from T-0445 that reproduces it. That writes the issue and `design/issues/summary.md`.

## Done when

- `design/tech/tech-stack.md` names the patched release for the three services and why.
- `flai issue close` has closed I-0089 with that reason, and `flai check --strict` is clean.

## Notes
