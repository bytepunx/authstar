---
id: T-0591
type: task
nature: improvement
title: A text merge driver keeps both sides of a conflict where each only added lines at one place, and stops on any other
status: done
parent: S-0141
owner: bytepunx
created: 2026-12-18T17:27:07Z
updated: 2026-12-18T19:42:57Z
transitions:
  - to: ready
    at: 2026-12-18T19:37:54Z
    by: agent-S-0141
  - to: in-progress
    at: 2026-12-18T19:37:54Z
    by: agent-S-0141
  - to: done
    at: 2026-12-18T19:42:57Z
    by: agent-S-0141
stream: S-0141
tags: [scripts, git]
touches: [scripts/merge-sibling-additions.sh, scripts/merge-sibling-additions.test.sh]
usage:
  source: log
  seconds: 303
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 35
      output: 10209
      cache_read: 2828954
      cache_write: 39027
      cost: 1.062
---
# T-0591 A text merge driver keeps both sides of a conflict where each only added lines at one place, and stops on any other

## Work

Write `scripts/merge-sibling-additions.sh`, POSIX `sh` under `set -eu`, a git merge driver called as `scripts/merge-sibling-additions.sh %O %A %B %P`. It runs `git merge-file --diff3 -p` on ours, the base, and theirs. A clean merge is written to `%A` and exits 0. Otherwise it reads each conflict hunk: one whose base part is empty, where both sides only added lines at the same place, becomes ours' lines followed by theirs'. When every hunk is of that kind it writes the result to `%A` and exits 0. When any hunk has a base part, where a side changed or removed a line, it leaves `%A` as `git merge-file` without `--diff3` writes it, with its conflict markers, and exits 1, so nothing is guessed.

Write `scripts/merge-sibling-additions.test.sh`, POSIX `sh` under `set -eu`, which calls the driver directly on temporary files. It reproduces I-0113's instance: from a base with a `## Publishing the client packages to npm` section followed by `## The dashboard`, ours adds a crates.io section and theirs a Go-module section at the same place, and the result holds both sections in that order with no markers, and passes the markdown lint the repository runs. It also checks two additions to the end of one list, and that a line both sides changed differently exits 1 with markers.

It waits for no task: it shares no path with the JSON driver's task.

## Done when

- `sh scripts/merge-sibling-additions.test.sh` passes.
- The driver settles I-0113's two added sections and stops on a changed line.

## Notes
