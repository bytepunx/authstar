---
id: T-0446
type: task
nature: remediation
title: Record consequent-postgres 2.1.1 in the tech stack and close I-0089
status: done
parent: S-0111
owner: bytepunx
created: 2026-12-09T00:17:23Z
updated: 2026-12-17T08:34:26Z
transitions:
  - to: ready
    at: 2026-12-17T08:33:59Z
    by: agent-S-0111
  - to: in-progress
    at: 2026-12-17T08:33:59Z
    by: agent-S-0111
  - to: done
    at: 2026-12-17T08:34:26Z
    by: agent-S-0111
stream: S-0111
tags: [keep, tower, herald]
touches: [design/tech/tech-stack.md, design/issues/I-0089-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md, design/issues/summary.md]
after: [T-0445]
usage:
  source: log
  seconds: 27
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 13
      output: 2775
      cache_read: 1057449
      cache_write: 36783
      cost: 0.5613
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
