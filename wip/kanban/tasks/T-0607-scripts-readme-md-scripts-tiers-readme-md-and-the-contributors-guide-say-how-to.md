---
id: T-0607
type: task
nature: remediation
title: scripts/README.md, scripts/tiers/README.md, and the contributors guide say how to add a tier, one line or file per tier
status: backlog
parent: S-0146
owner: bytepunx
created: 2026-12-23T03:32:24Z
updated: 2026-12-23T03:32:24Z
transitions: []
stream: S-0146
tags: [scripts, testing, docs]
touches: [scripts/README.md, scripts/tiers/README.md, docs/contributors/index.md]
after: [T-0605, T-0606]
---
# T-0607 scripts/README.md, scripts/tiers/README.md, and the contributors guide say how to add a tier, one line or file per tier

## Work

Waits for T-0605 and T-0606: it describes the tier scripts, the test, and the manifest's `paths` rule as they wrote them.

- In `scripts/README.md`, cut the `test.sh` row's sentence that names every language and image down to what `test.sh` does: the checks it runs first, `harness` and `scripts` first, `NODE_PROJECTS`, then each script under `tiers/`, and the exit 2 on an unknown name. Point at `tiers/README.md` for what each tier runs. Add a row for `tier-scripts.test.sh`.
- Write `scripts/tiers/README.md`: what a tier script is, how its name maps to the project's path, that it runs from the repository root under `set -eu`, and the steps to add one: the script, its tier in `system-flow.yaml` with the script in its `paths`, and nothing in `scripts/test.sh`. Name no tier in a list there: each script's own header comment says what it runs.
- In `docs/contributors/index.md`, cut the paragraph that lists each project's `scripts/test.sh <project>` command and image to the general form, with one example, and point at `scripts/tiers/README.md`. Rewrite the sentence that says a change to `scripts/test.sh` selects every tier to say what each change selects now. Add how to add a tier in steps, one line each.
- Write in the story's `## Notes` why `scripts/integration.sh` stays as it is: it has no per-project branch, and its projects come from `INTEGRATION_PROJECTS` in `scripts/lib-projects.sh`.

## Done when

- Neither `scripts/README.md` nor `docs/contributors/index.md` has a sentence or cell that names every language in turn; a new tier adds a file under `scripts/tiers/` and a line at most.
- Each describes how to add a tier, and the markdown tier passes on all three files.
- The story's Notes say why `scripts/integration.sh` stays.

## Notes

Drafted by planner-S-0146. S-0148 later makes the remaining listings one entry per line; this task changes only what describes the test tiers.
