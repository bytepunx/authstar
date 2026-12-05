---
id: T-0349
type: task
nature: remediation
title: Golden-path step 4c passes on a fresh kluster deploy of S-0075 and its rerun, then I-0068 is closed
status: done
parent: S-0075
owner: bytepunx
created: 2026-12-04T22:53:06Z
updated: 2026-12-05T20:36:04Z
transitions:
  - to: ready
    at: 2026-12-05T20:15:06Z
    by: agent-S-0075
  - to: in-progress
    at: 2026-12-05T20:15:07Z
    by: agent-S-0075
  - to: done
    at: 2026-12-05T20:36:04Z
    by: agent-S-0075
stream: S-0075
tags: [keep, kluster]
touches: [design/issues/I-0068-keep-s-stripe-webhook-after-its-signet-coordinated-restart-still-hangs-past-s.md, design/issues/summary.md]
after: [T-0343, T-0346]
usage:
  source: log
  seconds: 1257
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 68
      output: 18617
      cache_read: 5104398
      cache_write: 88857
      cost: 2.0018
---
# T-0349 Golden-path step 4c passes on a fresh kluster deploy of S-0075 and its rerun, then I-0068 is closed

## Work

Show on the cluster that the webhook answers after keep's restart. This task waits for T-0343 and T-0346: the deploy must carry the deadline and the Stripe timeout, so that a hang that remains answers 500 and names its step.

Deploy the story's branch with `flai kluster deploy S-0075 --job` (or the MCP tool `kluster_deploy`). Run its checks twice with `flai checks run S-0075 --job` (`kluster_checks`). The first run after the deploy is the one in which step 4c's Stripe key restarts keep under signet's lock. Read keep's log from each run: `request completed` for `POST /_authstar/webhooks/stripe`, and any `slow request` or deadline line. Quote the step 4c lines and keep's lines in the narrative.

Step 4c is intermittent, so a pass shows the bound, not the root cause. If keep logs a deadline line, its pending step names the cause. Record that step with `flai issue bump I-0068`, and say on a thread on the story whether it points at I-0059 (haberdasher's hash queue) or another cause. If step 4c fails with a 502, do not close the issue: bump it and ask on the thread.

Then close the issue with `flai issue close I-0068 --reason "<what fixed it>"`, naming the deadline, the Stripe timeout, and the specs. That updates `design/issues/summary.md`.

## Done when

- Two kluster check runs of S-0075 pass step 4c, one of them right after keep's restart, and keep's webhook request completed in each, quoted in the narrative.
- I-0068 is closed with a reason naming the fix, and `design/issues/summary.md` shows it closed.

## Notes
