---
id: T-0612
type: task
nature: remediation
title: scripts/merge-drivers.test.sh replays two branches that each add a client to every listing and to system-flow.yaml, and they merge clean with every entry kept
status: backlog
parent: S-0148
owner: bytepunx
created: 2026-12-23T03:43:30Z
updated: 2026-12-23T03:43:30Z
transitions: []
stream: S-0148
tags: [scripts, git, testing]
touches: [scripts/merge-drivers.test.sh]
after: [T-0610, T-0611]
---
# T-0612 scripts/merge-drivers.test.sh replays two branches that each add a client to every listing and to system-flow.yaml, and they merge clean with every entry kept

## Work

Extend the replay in `scripts/merge-drivers.test.sh` to the way the E-0008 client stories added a client (criterion 3). It waits for T-0610, whose one-entry-per-line shape of the listings the base tree copies, and for T-0611, whose `.gitattributes` line for `system-flow.yaml` it exercises.

- Grow `write_base` with excerpts of each listing as T-0610 leaves them: `docs/contributors/index.md`, `scripts/README.md`, `clients/README.md`, and `design/system/overview.md`. Add an excerpt of `system-flow.yaml` that holds the end of `projects:` and the client tiers followed by an integration tier, in the shape the manifest has once S-0146 has landed. Copy `.gitattributes` from the repository, as the test does today.
- Make one branch add a client, such as `kotlin`, and another, from the same base, add a different one, such as `swift`. Each adds one entry to every listing, one sub-project, and one tier, plus its release-please package as the existing replay does. Rebase the second onto the first. It must end clean, and so must `git merge-tree --write-tree`, which flai's trial merges use. Each file must then hold both sides' entries, the first branch's before the second's. Compare the merged `system-flow.yaml` with the expected text, since the test needs only git and node and has no YAML parser.
- Keep the existing cases. A branch that changes a line the other changed must still stop. A clone without the drivers configured must still conflict on the pair.
- If T-0611 found the manifest unsafe to merge by driver, replay the listings only, and leave a comment that names the thread raising it.

Run it with `flai test scripts/merge-drivers.test.sh`. Also show it fails when the `system-flow.yaml` line is left out of the copied `.gitattributes`.

## Done when

- `sh scripts/merge-drivers.test.sh` passes, replaying two branches that each add a client to every listing and to `system-flow.yaml`. Rebase and merge-tree both end clean, with every entry from both kept.
- Without the `system-flow.yaml` attribute the replay fails, as shown once and recorded in this task's Notes.
- The `scripts` tier passes.

## Notes

Drafted by planner-S-0148.
