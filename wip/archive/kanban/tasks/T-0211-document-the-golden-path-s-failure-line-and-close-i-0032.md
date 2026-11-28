---
id: T-0211
type: task
nature: remediation
title: Document the golden path's failure line and close I-0032
status: done
parent: S-0043
owner: bytepunx
created: 2026-11-27T23:54:32Z
updated: 2026-11-28T04:42:44Z
transitions:
  - to: ready
    at: 2026-11-28T04:41:46Z
    by: agent-S-0043
  - to: in-progress
    at: 2026-11-28T04:41:46Z
    by: agent-S-0043
  - to: done
    at: 2026-11-28T04:42:44Z
    by: agent-S-0043
stream: S-0043
tags: [integration, docs]
touches: [integration/README.md, design/issues/I-0032-the-golden-path-exits-without-a-fail-line-when-a-curl-to-tower-cannot-connect.md, design/issues/summary.md]
after: [T-0208, T-0210]
usage:
  source: log
  seconds: 58
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 12
      output: 1665
      cache_read: 1344359
      cache_write: 15327
      cost: 0.4229
---
# T-0211 Document the golden path's failure line and close I-0032

## Work

In `integration/README.md`'s "Golden-path scenario" section, say that a command that stops a step logs `FAIL: <step>: <command> exited <code> (line <n>)` before the scenario exits, and that curl's exit code 7 means it could not connect. Link I-0032.

Then close the issue with `flai issue close I-0032 --reason "<what fixed it>"`. Name the ERR trap in `integration/scripts/lib.sh` and the harness tier's case in `scripts/harness-config.test.mjs` that reproduces it. The command writes the issue's file and `design/issues/summary.md`.

This task waits for T-0208, whose behaviour it documents, and for T-0210, whose test is the evidence the reason cites.

## Done when

- `integration/README.md` describes the failure line.
- `flai issue list` no longer lists I-0032 as open, and its file gives the reason.
- `flai check --strict` is clean for the story.

## Notes
