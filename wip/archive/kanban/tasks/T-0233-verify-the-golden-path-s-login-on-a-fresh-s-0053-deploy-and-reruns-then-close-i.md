---
id: T-0233
type: task
nature: remediation
title: Verify the golden path's login on a fresh s-0053 deploy and reruns, then close I-0051
status: done
parent: S-0053
owner: bytepunx
created: 2026-11-28T04:45:53Z
updated: 2026-11-28T06:36:53Z
transitions:
  - to: ready
    at: 2026-11-28T05:16:31Z
    by: agent-S-0053
  - to: in-progress
    at: 2026-11-28T05:25:18Z
    by: agent-S-0053
  - to: done
    at: 2026-11-28T06:36:53Z
    by: agent-S-0053
stream: S-0053
tags: [tower, kluster]
touches: [design/issues/I-0051-tower-stalls-on-post-identities-resolve-after-its-post-provisioning-restart-so.md, design/issues/summary.md]
after: [T-0230, T-0231, T-0232]
usage:
  source: log
  seconds: 4295
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 176
      output: 36549
      cache_read: 14476172
      cache_write: 159585
      cost: 4.7694
---
# T-0233 Verify the golden path's login on a fresh s-0053 deploy and reruns, then close I-0051

## Work

Deploy namespace `s-0053` with `kluster_deploy` and run the checks with `kluster_checks`, then run the checks again at least twice at the same head. In each run, read tower's log after step 1's post-provisioning restart:

- Golden-path step 2's login reaches step 6's portcullis callback with no 500.
- The golden path's restart wait ended only once tower's `/_ready` answered 200.
- Note any slow-request line from T-0231, with its check's result.

Record the runs in the story's Notes under `### Verification`. When a run still fails at the callback, record the slow-request line with `flai issue bump I-0051` and say on a thread on the story what it shows, rather than close the issue.

When every run passes, close the issue with `flai issue close I-0051 --reason`, saying that tower's readiness now waits on a bounded query of the tables resolve reads, so the golden path no longer logs in while tower's queries stall, and that a slow request now logs whether Postgres answered.

Waits for T-0230, T-0231, and T-0232: the deploy must carry the probes, the log line, and the reproducing spec.

## Done when

- Three checks runs at one head pass golden-path step 2.
- I-0051 is closed with that reason, and `design/issues/summary.md` shows it closed.

## Notes
