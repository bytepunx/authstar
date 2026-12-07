---
id: T-0432
type: task
nature: remediation
title: Describe the boot-seed-pg-loss spec's cases in herald's TESTING.md as the fix leaves them
status: backlog
parent: S-0103
owner: bytepunx
created: 2026-12-07T22:17:20Z
updated: 2026-12-07T22:17:20Z
transitions: []
stream: S-0103
tags: [herald, docs]
touches: [herald/TESTING.md]
after: [T-0431]
---
# T-0432 Describe the boot-seed-pg-loss spec's cases in herald's TESTING.md as the fix leaves them

## Work

`herald/TESTING.md` lists `spec/integration/boot-seed-pg-loss.integration.spec.ts` with 3 cases and says `bootConsequent` boots on attempt 2. Bring that entry in line with the spec T-0431 leaves: the case count, that boot recovers on a later attempt with Postgres coming back once, and the new case that forces a third attempt.

Waits for T-0431, whose cases and assertions this entry describes.

## Done when

- The entry's case count and wording match the spec's cases at T-0431's commit.
- The markdown lint passes on `herald/TESTING.md`.

## Notes
