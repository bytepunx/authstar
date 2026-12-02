---
id: T-0301
type: task
nature: feature
title: chart/README.md says the hook makes ADR-0103's grants, the switch that turns it off, and the rights its token needs
status: backlog
parent: S-0069
owner: bytepunx
created: 2026-11-29T13:47:09Z
updated: 2026-11-29T13:47:09Z
transitions: []
stream: S-0069
tags: [hook]
touches: [chart/README.md]
after: [T-0298, T-0299]
---
# T-0301 chart/README.md says the hook makes ADR-0103's grants, the switch that turns it off, and the rights its token needs

## Work

Add to `chart/README.md`'s hook section: the four grants it makes and why (ADR-0103), that it leaves present grants alone, `hook.policies.create`, and that its operator token must be allowed to list and create policies. It waits for the grant list and the switch, which it names; it runs beside the runner task.

## Done when

- `chart/README.md` names the four grants, the switch, and the token's rights, and the markdown lint passes on it

## Notes
