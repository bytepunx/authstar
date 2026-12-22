---
id: I-0124
title: "The markdown tier lints git-ignored build output, so a local javadoc build under clients/java/*/target fails it on jquery license files"
class: defect
status: open
count: 1
cost: 5m
first_reported: 2026-12-22T09:25:09Z
last_reported: 2026-12-22T09:25:09Z
updated: 2026-12-22T09:25:09Z
---

# I-0124 The markdown tier lints git-ignored build output, so a local javadoc build under clients/java/*/target fails it on jquery license files

## Description
The markdown tier lints git-ignored build output, so a local javadoc build under clients/java/*/target fails it on jquery license files

## Instances

### 2026-12-22T09:25:09Z
Story: S-0134.
T-0555's local `mvn -Prelease verify` wrote javadoc's `legal/jquery*.md` under each `clients/java/*/target/reports/apidocs`. `scripts/lint-md.sh` globs `**/*.md` and `scripts/lint-md.markdownlint-cli2.yaml` does not leave out `**/target/**` (or git-ignored paths generally), so the markdown tier failed with 12 MD031/MD040 findings in files git ignores until the target folders were deleted. Adding `!**/target/**` to the lint config's ignores, or linting only tracked files, would prevent it.

## Remediation
