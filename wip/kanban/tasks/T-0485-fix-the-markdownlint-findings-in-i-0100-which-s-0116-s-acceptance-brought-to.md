---
id: T-0485
type: task
nature: remediation
title: Fix the markdownlint findings in I-0100, which S-0116's acceptance brought to main
status: done
parent: S-0117
owner: alex
created: 2026-12-16T01:43:57Z
updated: 2026-12-16T01:44:10Z
transitions:
  - to: ready
    at: 2026-12-16T01:44:06Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T01:44:06Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T01:44:10Z
    by: agent-S-0117
stream: S-0117
tags: [ci]
touches: [design/issues/I-0100-the-shared-kluster-dex-no-longer-registers-https-acme-authstar-app-oauth2-dex.md]
usage:
  source: log
  seconds: 4
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 418
      cache_read: 262465
      cache_write: 2982
      cost: 0.0842
---
# T-0485 Fix the markdownlint findings in I-0100, which S-0116's acceptance brought to main

## Work

S-0116's acceptance brought I-0100 to main with eight bare URLs and a bare address (MD034), and S-0117's close-out stopped at its markdown tier on them. Put each in backticks, as T-0478 did for the other issues, changing no word, count, or timestamp.

It waits for no task.

## Done when

- [ ] markdownlint reports 0 findings in I-0100
- [ ] the close-out's markdown tier passes

## Notes

Written by agent-S-0117 after the close-out of 2026-12-16T01:43Z stopped at the markdown tier.
