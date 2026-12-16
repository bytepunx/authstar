---
id: T-0481
type: task
nature: remediation
title: A markdown test tier runs scripts/lint-md.sh, so flai test and the close-out lint markdown as CI does
status: done
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:28:18Z
updated: 2026-12-16T00:09:26Z
transitions:
  - to: ready
    at: 2026-12-16T00:06:39Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:06:39Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:09:26Z
    by: agent-S-0117
stream: S-0117
tags: [ci, docs]
touches: [system-flow.yaml, scripts/README.md, design/tech/markdownlint-cli2.md, design/tech/README.md, scripts/lint-md.sh]
after: [T-0475, T-0476, T-0477, T-0478, T-0479]
usage:
  source: log
  seconds: 167
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 26
      output: 6082
      cache_read: 2111961
      cache_write: 26989
      cost: 0.7498
---
# T-0481 A markdown test tier runs scripts/lint-md.sh, so flai test and the close-out lint markdown as CI does

## Work

No tier in `system-flow.yaml` runs `scripts/lint-md.sh`, so neither `flai test` nor a story's close-out lints markdown (D-0114). `scripts/README.md` already calls it "the `markdown` tier".

1. Add a tier named `markdown` to `tests` in `system-flow.yaml`. Its command is `[scripts/lint-md.sh]` and its format `plain`. Its paths are `"**/*.md"`, `.markdownlint.yaml`, `.markdownlint-cli2.yaml`, and `scripts/lint-md.sh`. The script lints the whole repository whatever paths select it, as CI does.
2. Run `flai test markdown` and `flai test` on one changed markdown file. Confirm that both select the tier and pass.
3. Write `design/tech/markdownlint-cli2.md`: the version `npx` resolves, the CI action and its version, `DavidAnson/markdownlint-cli2-action@v20`, the two config files, and where each runs. Add its row to `design/tech/README.md`.
4. Bring `scripts/README.md`'s row for `lint-md.sh` in line with the tier and the ignore list.

It waits for T-0475, T-0476, T-0477, T-0478, and T-0479. Before they are done the tier fails on their findings, and on files under `wip/archive/` and `.flai-cache/`. Every task closed after the tier exists runs it.

## Done when

- [ ] `flai test markdown` passes in the story's worktree
- [ ] `flai test` on a changed `.md` file selects the `markdown` tier
- [ ] `design/tech/markdownlint-cli2.md` exists and `design/tech/README.md` lists it
- [ ] `flai check --strict` passes

## Notes

Drafted by planner-S-0117. D-0114 records that no tier lints markdown. Once this tier exists, the practice that entry describes ends: leaving findings on lines a story did not touch.
