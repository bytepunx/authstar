---
id: T-0510
type: task
nature: remediation
title: Describe the boot-warm-pg-loss spec's waits and cases in keep's TESTING.md as the fix leaves them
status: backlog
parent: S-0124
owner: bytepunx
created: 2026-12-16T03:22:28Z
updated: 2026-12-16T03:22:28Z
transitions: []
stream: S-0124
tags: [keep, testing, docs]
touches: [keep/TESTING.md]
after: [T-0509]
---
# T-0510 Describe the boot-warm-pg-loss spec's waits and cases in keep's TESTING.md as the fix leaves them

## Work

`keep/TESTING.md`'s entry for `spec/integration/boot-warm-pg-loss.integration.spec.ts` counts 5 cases. It says each wait between attempts makes a round trip, so the spec does not depend on how many attempts boot takes. The spec did not do that (I-0095). Rewrite the entry to match the spec T-0509 leaves: the case count, what each wait now waits for (the pool discarding the connection Postgres dropped), the attempts each recovery case expects, and the reproducing case if T-0509 added one. Name I-0095 and I-0089 as the reason.

It waits for T-0509, because it describes what that task leaves in the spec.

## Done when

- The entry's case count, waits, and attempts match the spec on the story branch.
- The markdown lint passes on `keep/TESTING.md`.

## Notes
