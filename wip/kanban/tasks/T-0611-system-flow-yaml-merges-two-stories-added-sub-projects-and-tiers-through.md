---
id: T-0611
type: task
nature: remediation
title: system-flow.yaml merges two stories' added sub-projects and tiers through authstar-sibling, and flai check --strict passes on the result
status: backlog
parent: S-0148
owner: bytepunx
created: 2026-12-23T03:43:19Z
updated: 2026-12-23T03:43:19Z
transitions: []
stream: S-0148
tags: [scripts, git]
touches: [".gitattributes", scripts/install-merge-drivers.sh, scripts/merge-sibling-additions.sh, scripts/merge-sibling-additions.test.sh, system-flow.yaml]
---
# T-0611 system-flow.yaml merges two stories' added sub-projects and tiers through authstar-sibling, and flai check --strict passes on the result

## Work

Give `system-flow.yaml` a merge driver so two stories that each add a sub-project and its tier rebase onto each other with no conflict (criterion 2). It waits for no task: it changes none of the listing files.

- Add `system-flow.yaml merge=authstar-sibling` to `.gitattributes`, under the comment that explains the drivers. A client story appends one entry at the end of `projects:`, before `dashboard:`, and one tier after the last client tier, before the first `*-integration` tier. Those are whole lines added at one place, which `scripts/merge-sibling-additions.sh` already settles. On a path that is not `*.md` it joins ours' lines then theirs' with no blank line: check that this holds for YAML, and change the script only if it does not.
- Check that it is safe in a file flai owns. flai writes `system-flow.yaml` with `flai subproject` and `flai manifest set` (D-0139), and reads it on every command. In a scratch copy of the repository, make two branches from one base that each add a sub-project and a tier as a client story does. Rebase one onto the other with the driver configured and check that both entries are kept, in order, and that `flai check --strict` passes on the result. A hunk where both sides changed one line, such as the `scripts` tier's `paths` line, must still stop on a conflict, and must not be settled.
- If that cannot be done safely, leave `.gitattributes` without the line. Say why under the story's Notes, and raise it with flai on a thread on `system-flow.yaml` to the operator, as criterion 2 allows. Then T-0612 replays only the listings.
- Add a YAML case to `scripts/merge-sibling-additions.test.sh`: two entries appended at one place in a YAML list merge with no markers and no blank line between them. Also add one where both sides change one value, which still exits 1 with markers.
- Make the comment in `scripts/install-merge-drivers.sh` that says what `authstar-sibling` is for name the manifest too.

If a driver of its own proves necessary, such as a YAML-aware one, its script is a new file under `scripts/`. Add it, and its test, to this task's touches. The story's agent, not a task sub-agent, adds both paths to the `scripts` tier's `paths` in `system-flow.yaml` with `flai manifest set` (D-0139).

Run the `scripts` tier with `flai test` on the changed paths.

## Done when

- Two branches that each add a sub-project and its tier to `system-flow.yaml` rebase onto each other in a scratch repository with no conflict, both entries are kept, and `flai check --strict` passes on the result. Otherwise, the story's Notes say why it is unsafe and a thread raises it.
- A change both sides make to one line of `system-flow.yaml` still conflicts.
- `scripts/merge-sibling-additions.test.sh` covers the YAML cases and passes, as does the `scripts` tier.

## Notes

Drafted by planner-S-0148.
