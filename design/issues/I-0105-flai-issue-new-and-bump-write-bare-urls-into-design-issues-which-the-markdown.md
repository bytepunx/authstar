---
id: I-0105
title: flai issue new and bump write bare URLs into design/issues, which the markdown tier rejects, so one story's issue record stops another story's close-out once it reaches main
class: defect
status: open
count: 1
cost: 10m
first_reported: 2026-12-16T01:44:20Z
last_reported: 2026-12-16T01:44:20Z
updated: 2026-12-16T01:44:20Z
---

# I-0105 flai issue new and bump write bare URLs into design/issues, which the markdown tier rejects, so one story's issue record stops another story's close-out once it reaches main

## Description
flai issue new and bump write bare URLs into design/issues, which the markdown tier rejects, so one story's issue record stops another story's close-out once it reaches main

## Instances

### 2026-12-16T01:44:20Z
Story: S-0117.
S-0117's close-out at 93f21a2 (2026-12-16T01:43Z) stopped at the markdown tier S-0117 added (T-0481). The cause was 8 MD034 findings in I-0100, which S-0116 recorded, and which reached main when S-0116 was accepted at 00:37Z. flai issue new/bump write the title into the H1 and the description, and the note into an instance, as given. flai lints the markdown it writes in wip/, but not what it writes in design/issues, so a URL or an address in a title or note passes flai and fails the lint, in CI and in every later story's markdown tier. T-0478 and T-0485 fixed 8 such issues by hand. Fixed in I-0100 by T-0485 (2b314f5). The fix belongs in flai (D-0107): lint what issue new and bump write with the project's markdownlint configuration, as flai does for wip/, and refuse or escape what it rejects. Until then, write URLs in issue titles and notes in backticks.

## Remediation
