---
id: T-0610
type: task
nature: remediation
title: Each listing of clients or languages in the docs, scripts/README.md, clients/README.md, and the system overview is one entry per line
status: backlog
parent: S-0148
owner: bytepunx
created: 2026-12-23T03:43:08Z
updated: 2026-12-23T03:43:08Z
transitions: []
stream: S-0148
tags: [documentation, clients]
touches: [docs/contributors/index.md, scripts/README.md, design/system/overview.md, clients/README.md]
---
# T-0610 Each listing of clients or languages in the docs, scripts/README.md, clients/README.md, and the system overview is one entry per line

## Work

Turn every sentence or table cell that names each client or language in turn into a list or table with one entry per line, so a new client adds a line and edits none (criterion 1). It waits for no task: the story waits for S-0147, and through it S-0146, which rewrite `docs/contributors/index.md` and `scripts/README.md` first, so work the files as they stand once those have landed.

Found at planning, on main before S-0146 and S-0147:

- `docs/contributors/index.md`: the `make test` row of the commands table, the row after it, and the CI paragraph each name all six clients in one cell or sentence.
- `scripts/README.md`: the `test.sh` row names each client's toolchain in one cell.
- `design/system/overview.md`: the `clients` row of the parts table names every client package in one cell.
- `clients/README.md`: its layout block is one line per client already; check the prose around it, such as the TypeScript bullet under "Core, and how framework packages consume it", and leave it when no client listing is in one sentence.

A markdown table cell cannot hold a list: leave the cell a sentence that names no client, such as "each client's tier, listed below", and put the entries in a list or table under the table, one per line. Keep every fact the sentence held. Add new entries at the end of a list, never in the middle. Search all of `docs/` for others, as with `grep -n -E 'Go|Python|Java|Elixir|\.NET|Rust|Ruby'`, since the criterion names the folder. Bump `updated` in the front matter of each design and docs file you change.

When S-0136 (Ruby) has landed, its entries join each listing like the others.

Run the markdown lint on the changed files with `flai test` on their paths.

## Done when

- No line in `docs/`, `scripts/README.md`, `clients/README.md`, or `design/system/overview.md` names three or more clients or languages in turn.
- Each listing is a list or table with one client per line, and every fact the old sentences held is still there.
- The markdown lint passes on the changed files.

## Notes

Drafted by planner-S-0148.
