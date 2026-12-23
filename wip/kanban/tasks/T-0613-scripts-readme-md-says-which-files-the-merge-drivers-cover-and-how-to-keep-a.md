---
id: T-0613
type: task
nature: remediation
title: scripts/README.md says which files the merge drivers cover and how to keep a new listing mergeable
status: backlog
parent: S-0148
owner: bytepunx
created: 2026-12-23T03:43:38Z
updated: 2026-12-23T03:43:38Z
transitions: []
stream: S-0148
tags: [documentation, scripts, git]
touches: [scripts/README.md]
after: [T-0610, T-0611, T-0612]
---
# T-0613 scripts/README.md says which files the merge drivers cover and how to keep a new listing mergeable

## Work

Document the merge drivers in `scripts/README.md` (criterion 4). It waits for T-0610, which changes the same file, and for T-0611 and T-0612, whose driver coverage and replay it describes.

- Under the scripts table, add a short section on the merge drivers. List each file `.gitattributes` gives a driver, one per line, grouped by driver: `authstar-json`, `authstar-sibling`, and `union` for `CHANGELOG.md`. Say how to keep a new listing mergeable: one entry per line, new entries at the end of the list or table, and never a sentence or table cell that names every client. A listing that more than one story adds to gets a `merge=authstar-sibling` line in `.gitattributes`. Say what the drivers leave to a person: a line both sides changed.
- Bring the rows of `install-merge-drivers.sh`, `merge-sibling-additions.sh`, `merge-sibling-additions.test.sh`, and `merge-drivers.test.sh` in line with what T-0611 and T-0612 changed, and with any driver script T-0611 added.

Run the markdown lint on the file with `flai test scripts/README.md`.

## Done when

- `scripts/README.md` names every file the drivers cover, one per line, and says how to keep a new listing mergeable.
- Its rows for the merge-driver scripts and tests describe them as they now stand.
- The markdown lint passes on it.

## Notes

Drafted by planner-S-0148.
