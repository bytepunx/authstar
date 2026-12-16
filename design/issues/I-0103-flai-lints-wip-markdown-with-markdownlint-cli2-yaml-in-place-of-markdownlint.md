---
id: I-0103
title: flai lints wip/ markdown with .markdownlint-cli2.yaml in place of .markdownlint.yaml when both are at the root, so flai check --strict warns on thousands of headings the project's rules allow
class: defect
status: open
count: 1
cost: 30m
first_reported: 2026-12-16T00:13:56Z
last_reported: 2026-12-16T00:13:56Z
updated: 2026-12-16T00:13:56Z
---

# I-0103 flai lints wip/ markdown with .markdownlint-cli2.yaml in place of .markdownlint.yaml when both are at the root, so flai check --strict warns on thousands of headings the project's rules allow

## Description
flai lints wip/ markdown with .markdownlint-cli2.yaml in place of .markdownlint.yaml when both are at the root, so flai check --strict warns on thousands of headings the project's rules allow

## Instances

### 2026-12-16T00:13:56Z
Story: S-0117.
S-0117's T-0482, 2026-12-16, flai 1.122.7 (host and go install @latest alike). With a .markdownlint-cli2.yaml at the repository root holding only gitignore and ignores, flai check --strict on main merged with story/S-0117 reported 3698 warnings (markdown.MD022 2569, markdown.MD025 1127) on wip/ files, and exited 1. Without the file it reported none. markdownlint-cli2 itself reads both files, the cli2 file for ignores and .markdownlint.yaml for rules. flai follows neither the cli2 semantics nor a config: {extends: .markdownlint.yaml} in the cli2 file (still 3698); it honours only an inline config key. Worked around in S-0117 (T-0484) by moving the ignore list to scripts/lint-md.markdownlint-cli2.yaml and passing it with --config. The fix belongs in flai (system-flow), as D-0107 says of flai defects: read .markdownlint.yaml beside a .markdownlint-cli2.yaml that has no config key, as markdownlint-cli2 does.

## Remediation
