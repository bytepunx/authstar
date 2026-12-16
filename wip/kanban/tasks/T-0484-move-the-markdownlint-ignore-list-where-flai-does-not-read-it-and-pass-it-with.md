---
id: T-0484
type: task
nature: remediation
title: Move the markdownlint ignore list where flai does not read it, and pass it with --config in the script and the workflow
status: done
parent: S-0117
owner: alex
created: 2026-12-16T00:13:01Z
updated: 2026-12-16T00:13:50Z
transitions:
  - to: ready
    at: 2026-12-16T00:13:08Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:13:09Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:13:50Z
    by: agent-S-0117
stream: S-0117
tags: [ci]
touches: [scripts/lint-md.markdownlint-cli2.yaml, scripts/lint-md.sh, ".github/workflows/system-flow-check.yml", system-flow.yaml, design/tech/markdownlint-cli2.md, scripts/README.md]
usage:
  source: log
  seconds: 41
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 1584
      cache_read: 610386
      cache_write: 12376
      cost: 0.2504
---
# T-0484 Move the markdownlint ignore list where flai does not read it, and pass it with --config in the script and the workflow

## Work

T-0482 found that with `.markdownlint-cli2.yaml` at the repository root, flai 1.122.7's lint of `wip/` markdown reads that file in place of `.markdownlint.yaml`, follows no `extends`, and so lints `wip/` with markdownlint's defaults: 3698 `markdown.MD022` and `MD025` warnings, and `flai check --strict` exits 1 on main once the story merges.

1. Move `.markdownlint-cli2.yaml` to `scripts/lint-md.markdownlint-cli2.yaml`, beside the script that reads it, keeping every entry and its reason.
2. Pass it with `--config` in `scripts/lint-md.sh` and with the action's `config` input in `.github/workflows/system-flow-check.yml`, so that both read the one list and `.markdownlint.yaml` stays the only source of rules.
3. Replace `.markdownlint-cli2.yaml` with `scripts/lint-md.markdownlint-cli2.yaml` in the `markdown` tier's paths, with `flai manifest set`, and in `design/tech/markdownlint-cli2.md` and `scripts/README.md`.

It waits for no task. T-0482 waits for it, since it runs both workflow steps on the result.

## Done when

- [ ] No `.markdownlint-cli2.yaml` is at the repository root
- [ ] `scripts/lint-md.sh` and the workflow read `scripts/lint-md.markdownlint-cli2.yaml`, and the lint reports 0 issues
- [ ] flai@latest's `flai check --strict` on main merged with the branch finds no `markdown.*` warning

## Notes

Written by agent-S-0117 during T-0482.
