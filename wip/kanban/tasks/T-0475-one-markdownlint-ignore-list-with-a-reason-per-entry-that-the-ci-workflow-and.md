---
id: T-0475
type: task
nature: remediation
title: One markdownlint ignore list, with a reason per entry, that the CI workflow and scripts/lint-md.sh both read
status: done
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:27:19Z
updated: 2026-12-16T00:04:19Z
transitions:
  - to: ready
    at: 2026-12-16T00:02:23Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:02:23Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:04:19Z
    by: agent-S-0117
stream: S-0117
tags: [ci]
touches: [".markdownlint-cli2.yaml", scripts/lint-md.sh, ".github/workflows/system-flow-check.yml"]
usage:
  source: log
  seconds: 116
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 3
      output: 681
      cache_read: 262536
      cache_write: 5323
      cost: 0.1077
---
# T-0475 One markdownlint ignore list, with a reason per entry, that the CI workflow and scripts/lint-md.sh both read

## Work

The CI step and `scripts/lint-md.sh` each spell out their own globs, and neither leaves out `wip/archive/**`. Run locally, the script also lints `.flai-cache/**`, the git-ignored worktrees and kluster copies that CI never sees, so it reports each finding several times over.

1. Write `.markdownlint-cli2.yaml` at the repository root with an `ignores` list. Give each entry a comment that says why it is left out:
   - `**/node_modules/**`, `**/testdata/**`, `bin/**`: what the workflow leaves out today.
   - `wip/archive/**`: never edited after `flai archive` moves it there.
   - `.flai-cache/**`: git-ignored, and holds flai's worktrees and kluster copies of the repository. `gitignore: true` covers it too.
   - `clients/typescript/*/CHANGELOG.md`: release-please writes them, as `clients/release-please-config.json` configures it. They carry its double blank lines (MD012).
2. Leave out no other path unless its markdown is generated rather than written. Name the generator in the entry's comment.
3. Make the workflow's lint step and `scripts/lint-md.sh` read that one list, so that the two cannot drift. Both files come from the template (`system-flow.lock.yaml`). Keep the change to them as small as it can be, since `flai upgrade` may bring them back.
4. Touch `.markdownlint.yaml` only to relax a rule that conflicts with markdown flai generates. Write the reason in a comment beside it. No such rule is known when this is planned.

It waits for no task. The fixes to the documents run beside it, since they change none of its files.

## Done when

- [ ] `.markdownlint-cli2.yaml` leaves out `wip/archive/**`, `.flai-cache/**`, and the generated changelogs, each with its reason beside it
- [ ] `scripts/lint-md.sh` and the workflow's lint step read the same ignore list, and neither reports a file under `wip/archive/` or `.flai-cache/`
- [ ] `flai check --strict` and the markdown lint pass on the files this task changed

## Notes

Drafted by planner-S-0117.
