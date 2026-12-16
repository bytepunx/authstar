---
id: T-0482
type: task
nature: remediation
title: Run both steps of the system-flow check workflow as CI runs them, and show each passes before review
status: done
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:28:31Z
updated: 2026-12-16T00:14:46Z
transitions:
  - to: ready
    at: 2026-12-16T00:09:47Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:09:47Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:14:46Z
    by: agent-S-0117
stream: S-0117
tags: [ci]
touches: [".github/workflows/system-flow-check.yml"]
after: [T-0480, T-0481, T-0484]
usage:
  source: log
  seconds: 299
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 49
      output: 11068
      cache_read: 4264146
      cache_write: 86456
      cost: 1.7493
---
# T-0482 Run both steps of the system-flow check workflow as CI runs them, and show each passes before review

## Work

Criterion 5 can be seen only on main, after the story merges. Before review, show that each step of `.github/workflows/system-flow-check.yml` passes when run as CI runs it.

1. Lint step: in the story's worktree, run markdownlint-cli2 at the version `DavidAnson/markdownlint-cli2-action@v20` bundles, with the workflow's globs and the shared ignore list. It reports 0 issues.
2. Check step: install flai as CI does, `go install github.com/bytepunx/system-flow/flai@latest`, with `GOBIN` set to a scratch folder so that the host's flai is left alone. Run that binary's `flai check --strict` in the main checkout, which holds T-0480's archive. It exits 0. If `@latest` differs from the host's flai and finds what the host's does not, fix the finding, or pin the version in the workflow with the reason beside it.
3. Write in the story's Notes the two versions, the two results, and the date. Note that criterion 5 is confirmed on main after acceptance with `gh run list --workflow system-flow-check.yml --branch main --limit 1`.

It waits for T-0480, the archive that the check step needs, and T-0481, the last change to what the lint step reads.

## Done when

- [ ] the lint step, run as CI runs it, reports 0 issues
- [ ] `flai check --strict` from `go install ...@latest` exits 0 in the main checkout
- [ ] the versions and results are in S-0117's Notes

## Notes

Drafted by planner-S-0117.
