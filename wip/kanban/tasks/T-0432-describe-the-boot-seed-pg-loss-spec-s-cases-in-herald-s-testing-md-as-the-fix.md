---
id: T-0432
type: task
nature: remediation
title: Describe the boot-seed-pg-loss spec's cases in herald's TESTING.md as the fix leaves them
status: done
parent: S-0103
owner: bytepunx
created: 2026-12-07T22:17:20Z
updated: 2026-12-16T01:53:41Z
transitions:
  - to: ready
    at: 2026-12-16T01:53:12Z
    by: agent-S-0103
  - to: in-progress
    at: 2026-12-16T01:53:12Z
    by: agent-S-0103
  - to: done
    at: 2026-12-16T01:53:41Z
    by: agent-S-0103
stream: S-0103
tags: [herald, docs]
touches: [herald/TESTING.md]
after: [T-0431]
usage:
  source: log
  seconds: 29
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 6
      output: 1204
      cache_read: 320464
      cache_write: 10830
      cost: 0.1748
---
# T-0432 Describe the boot-seed-pg-loss spec's cases in herald's TESTING.md as the fix leaves them

## Work

`herald/TESTING.md` lists `spec/integration/boot-seed-pg-loss.integration.spec.ts` with 3 cases and says `bootConsequent` boots on attempt 2. Bring that entry in line with the spec T-0431 leaves: the case count, that boot recovers on a later attempt with Postgres coming back once, and the new case that forces a third attempt.

Waits for T-0431, whose cases and assertions this entry describes.

## Done when

- The entry's case count and wording match the spec's cases at T-0431's commit.
- The markdown lint passes on `herald/TESTING.md`.

## Notes
