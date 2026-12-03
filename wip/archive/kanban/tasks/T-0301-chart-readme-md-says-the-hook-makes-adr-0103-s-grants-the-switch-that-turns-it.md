---
id: T-0301
type: task
nature: feature
title: chart/README.md says the hook makes ADR-0103's grants, the switch that turns it off, and the rights its token needs
status: done
parent: S-0069
owner: bytepunx
created: 2026-11-29T13:47:09Z
updated: 2026-12-03T21:04:58Z
transitions:
  - to: ready
    at: 2026-12-03T21:03:23Z
    by: agent-S-0069
  - to: in-progress
    at: 2026-12-03T21:03:23Z
    by: agent-S-0069
  - to: done
    at: 2026-12-03T21:04:58Z
    by: agent-S-0069
stream: S-0069
tags: [hook]
touches: [chart/README.md]
after: [T-0298, T-0299]
usage:
  source: log
  seconds: 95
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 22
      output: 5124
      cache_read: 1782489
      cache_write: 25700
      cost: 0.6483
---
# T-0301 chart/README.md says the hook makes ADR-0103's grants, the switch that turns it off, and the rights its token needs

## Work

Add to `chart/README.md`'s hook section: the four grants it makes and why (ADR-0103), that it leaves present grants alone, `hook.policies.create`, and that its operator token must be allowed to list and create policies. It waits for the grant list and the switch, which it names; it runs beside the runner task.

## Done when

- `chart/README.md` names the four grants, the switch, and the token's rights, and the markdown lint passes on it

## Notes
