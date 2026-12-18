---
id: T-0590
type: task
nature: improvement
title: A JSON merge driver keeps both sides' sibling keys added to one object and stops on a key both sides change
status: done
parent: S-0141
owner: bytepunx
created: 2026-12-18T17:26:58Z
updated: 2026-12-18T19:42:51Z
transitions:
  - to: ready
    at: 2026-12-18T19:37:54Z
    by: agent-S-0141
  - to: in-progress
    at: 2026-12-18T19:37:54Z
    by: agent-S-0141
  - to: done
    at: 2026-12-18T19:42:51Z
    by: agent-S-0141
stream: S-0141
tags: [scripts, git]
touches: [scripts/merge-json.mjs, scripts/merge-json.test.sh]
usage:
  source: log
  seconds: 297
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 4888
      cache_read: 1200754
      cache_write: 18173
      cost: 0.4728
---
# T-0590 A JSON merge driver keeps both sides' sibling keys added to one object and stops on a key both sides change

## Work

Write `scripts/merge-json.mjs`, a git merge driver called as `node scripts/merge-json.mjs %O %A %B %P`. It parses the base, ours, and theirs as JSON and merges them three ways, object by object:

- a key only one side added, removed, or changed takes that side's value;
- a key both sides added or changed to the same value takes it;
- a key both sides changed to different values, or a value that is not an object on both sides where they differ, is a conflict.

With no conflict it writes the merged document to `%A`, two-space indented with a final newline as the release-please files are, ours' key order first and theirs' new keys after, and exits 0. With a conflict, or a file that does not parse, it falls back to `git merge-file` on the three files, so `%A` holds the usual conflict markers, and exits 1.

Write `scripts/merge-json.test.sh`, POSIX `sh` under `set -eu`, which calls the driver directly on temporary files. It reproduces I-0113's instance: from a base `clients/release-please-config.json` and `.release-please-manifest.json`, ours adds `rust` and theirs adds `go`, and the result is valid JSON holding both. It also checks that two different values for one key exit 1 with markers, and that a file that does not parse exits 1.

It waits for no task: it shares no path with the text driver's task.

## Done when

- `sh scripts/merge-json.test.sh` passes.
- The driver settles I-0113's `rust` and `go` additions to both release-please files, and stops on a real conflict.

## Notes
