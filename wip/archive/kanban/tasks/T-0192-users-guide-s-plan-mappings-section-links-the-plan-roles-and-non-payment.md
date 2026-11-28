---
id: T-0192
type: task
nature: feature
title: Users guide's Plan mappings section links the Plan roles and non-payment section instead of repeating it
status: done
parent: S-0008
owner: alex
created: 2026-11-27T23:36:11Z
updated: 2026-11-27T23:36:51Z
transitions:
  - to: ready
    at: 2026-11-27T23:36:21Z
    by: agent-S-0008
  - to: in-progress
    at: 2026-11-27T23:36:21Z
    by: agent-S-0008
  - to: done
    at: 2026-11-27T23:36:25Z
    by: agent-S-0008
stream: S-0008
tags: []
touches: [docs/users/index.md, design/issues/I-0020-overlap-messages-fire-for-design-issues-summary-md-a-generated-file-flai.md]
usage:
  source: log
  seconds: 4
  estimated: true
  priced_by: harness
  models: []
---

# T-0192 Users guide's Plan mappings section links the Plan roles and non-payment section instead of repeating it

## Work

S-0005, now on main, added "Plan roles and non-payment" to `docs/users/index.md`. The sync merged S-0008's "Plan mappings" section after it, so the guide says the degrade rule twice. Replace T-0133's sentence in "Plan mappings" with a link to S-0005's section, keep S-0005's section whole, drop the stray blank line the merge left, and bump `updated` (MS-0019). Waits for nothing: it is the only open task.

## Done when

- "Plan mappings" links "Plan roles and non-payment" and no longer restates the rule.
- "Plan roles and non-payment" is as main has it.
- The file has no doubled blank line and its `updated` is 2026-11-27.

## Notes
