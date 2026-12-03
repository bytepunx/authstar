---
id: T-0329
type: task
nature: feature
title: design/system/overview.md's chart row says the hook makes ADR-0103's signet policy grants
status: done
parent: S-0069
owner: alex
created: 2026-12-03T21:05:10Z
updated: 2026-12-03T21:05:25Z
transitions:
  - to: ready
    at: 2026-12-03T21:05:23Z
    by: agent-S-0069
  - to: in-progress
    at: 2026-12-03T21:05:23Z
    by: agent-S-0069
  - to: done
    at: 2026-12-03T21:05:25Z
    by: agent-S-0069
stream: S-0069
tags: []
touches: [design/system/overview.md]
usage:
  source: log
  seconds: 2
  estimated: true
  priced_by: harness
  models: []
---

# T-0329 design/system/overview.md's chart row says the hook makes ADR-0103's signet policy grants

## Work

The living design names what the chart's hook does. Add to the chart row of `design/system/overview.md` § Parts that the hook makes ADR-0103's four signet policy grants before it writes any bundle, with ADR-0103 among the row's decisions, and bump `updated`. It waits for nothing: the behaviour it describes is committed by T-0298 to T-0300.

## Done when

- The chart row names the grants and links ADR-0103
- `flai check --strict` passes

## Notes
