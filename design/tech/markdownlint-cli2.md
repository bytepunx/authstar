---
title: markdownlint-cli2
updated: 2026-12-16
status: active
topics: [documentation, ci, testing]
---

# markdownlint-cli2

markdownlint-cli2 lints every markdown file in the repository, in CI and locally, with the same rules, the same files left out, and the same version.

## Versions

| Where | How it runs | Version |
|-------|-------------|---------|
| CI, the `system-flow check` workflow's first step | `DavidAnson/markdownlint-cli2-action@v20` over `**/*.md` | markdownlint-cli2 0.18.1, which the action bundles |
| Locally, `scripts/lint-md.sh` | `npx --yes markdownlint-cli2@0.18.1 "**/*.md"`, run by `make lint-md` and the `markdown` test tier in `system-flow.yaml` | 0.18.1, pinned to match the action |

Move both together: a newer markdownlint can find what the other does not. When the action's major version moves, set the script's pin to the markdownlint-cli2 its `package.json` names.

## Configuration

| File | Holds |
|------|-------|
| `.markdownlint.yaml` | The rules. Each rule relaxed says why beside it. |
| `.markdownlint-cli2.yaml` | The paths left out, each with its reason: dependencies, test fixtures, git-ignored output, flai's `.flai-cache` worktrees, `wip/archive`, and the client changelogs release-please writes. |

markdownlint-cli2 reads both files by itself, so neither the workflow nor the script names a path to leave out.

## Why

It is the CLI the system-flow template's workflow runs. Running the same CLI at the same version locally, through `flai test` and the close-out, catches a finding before it reaches main.

Considered: `markdownlint-cli`, the older CLI over the same rules, which reads neither `.markdownlint-cli2.yaml` nor the action's globs, so the two runs could drift; and an unpinned `npx markdownlint-cli2`, which resolved 0.24.2 on 2026-12-16 while CI ran 0.18.1.
