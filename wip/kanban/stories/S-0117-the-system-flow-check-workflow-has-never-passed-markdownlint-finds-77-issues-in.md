---
id: S-0117
type: story
nature: remediation
title: "The system-flow check workflow has never passed: markdownlint finds 77 issues in 47 files, and flai check --strict fails on two unarchived cancelled stories"
status: backlog
owner: alex
created: 2026-12-10T23:23:32Z
updated: 2026-12-10T23:23:32Z
transitions: []
tags: [ci]
topics: [ci, documentation]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0117 The system-flow check workflow has never passed: markdownlint finds 77 issues in 47 files, and flai check --strict fails on two unarchived cancelled stories

## Goal

Main's `system-flow check` workflow has failed on every one of its 47 runs. Its first step, `DavidAnson/markdownlint-cli2-action@v20` over `**/*.md` with the repository's `.markdownlint.yaml`, reports 77 issues in 47 files. The same 77 issues are reproduced locally with `npx markdownlint-cli2 "**/*.md" "!**/node_modules/**" "!**/testdata/**" "!bin/**"`. By rule: MD040 fenced-code-language 33, MD034 no-bare-urls 15, MD012 no-multiple-blanks 11, MD036 4, MD031 4, MD037 3, MD049 2, and MD038, MD029, MD028, MD018, MD004 one each. They fall across `design/adrs/`, `design/issues/`, `design/stories/`, `clients/typescript/*/CHANGELOG.md`, and herald's, keep's, and portcullis's `TESTING.md` and `README.md`. One is in `wip/archive/agents/S-0006.md`, which is not to be edited.

The step after it, `flai check --strict`, would fail too: it exits 1 on two warnings, `item.archive` for cancelled stories S-0082 and S-0092, which `flai archive` clears.

Make the workflow pass, and keep it passing.

## Acceptance criteria
- [ ] The workflow's lint globs exclude `wip/archive/**`, which is not edited after archiving, and any other folder whose markdown is generated rather than written. Each exclusion's reason is recorded beside it.
- [ ] Every remaining markdownlint issue is fixed in the document itself, not by disabling a rule in `.markdownlint.yaml`. The exception is a rule that conflicts with the documentation standard (`design/system/documentation-standard.md`) or with markdown flai generates; that rule is relaxed with a comment saying why. The local run with the workflow's globs reports 0 issues.
- [ ] Cancelled stories S-0082 and S-0092 are archived, and `flai check --strict` exits 0.
- [ ] Markdown lint runs locally the way CI runs it, through a `flai test` tier or the `Makefile`, so a story's close-out catches a new issue before it reaches main.
- [ ] After the story merges, the `system-flow check` workflow on main passes.

## Tasks

## Notes

Found on 2026-12-10 while troubleshooting main's failing build: system-flow check run 48386303998. The CI workflow's clippy failure is a separate story.
