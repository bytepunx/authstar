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
| CI, the `system-flow check` workflow's first step | `DavidAnson/markdownlint-cli2-action@v20` over `**/*.md`, with `config: scripts/lint-md.markdownlint-cli2.yaml` | markdownlint-cli2 0.18.1, which the action bundles |
| Locally, `scripts/lint-md.sh` | `npx --yes markdownlint-cli2@0.18.1 --config scripts/lint-md.markdownlint-cli2.yaml "**/*.md"`, run by `make lint-md` and the `markdown` test tier in `system-flow.yaml` | 0.18.1, pinned to match the action |

Move both together: a newer markdownlint can find what the other does not. When the action's major version moves, set the script's pin to the markdownlint-cli2 its `package.json` names.

## Configuration

| File | Holds |
|------|-------|
| `.markdownlint.yaml` | The rules. Each rule relaxed says why beside it. |
| `scripts/lint-md.markdownlint-cli2.yaml` | The paths left out, each with its reason: dependencies, test fixtures, git-ignored output, flai's `.flai-cache` worktrees, `wip/archive`, and the client changelogs release-please writes. |

markdownlint-cli2 reads `.markdownlint.yaml` by itself. The workflow and the script each pass the ignore list with `--config`, or the action's `config` input, so neither names a path to leave out.

The ignore list is not `.markdownlint-cli2.yaml` at the repository root. flai lints the markdown it writes in `wip/` with the project's markdownlint configuration, and flai 1.122.7, finding that file, reads it in place of `.markdownlint.yaml` and follows no `extends`: it then warns on thousands of `wip/` headings the project's rules allow, and `flai check --strict` fails.

## Why

It is the CLI the system-flow template's workflow runs. Running the same CLI at the same version locally, through `flai test` and the close-out, catches a finding before it reaches main.

Considered: `markdownlint-cli`, the older CLI over the same rules, which reads neither a markdownlint-cli2 config file nor the action's globs, so the two runs could drift; and an unpinned `npx markdownlint-cli2`, which resolved 0.24.2 on 2026-12-16 while CI ran 0.18.1.
