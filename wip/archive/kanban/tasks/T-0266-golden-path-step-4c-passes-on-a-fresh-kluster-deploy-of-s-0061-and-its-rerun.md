---
id: T-0266
type: task
nature: remediation
title: Golden-path step 4c passes on a fresh kluster deploy of S-0061 and its rerun, then I-0056 is closed
status: done
parent: S-0061
owner: bytepunx
created: 2026-11-28T22:05:00Z
updated: 2026-11-29T07:24:22Z
transitions:
  - to: ready
    at: 2026-11-28T22:09:18Z
    by: agent-S-0061
  - to: in-progress
    at: 2026-11-29T07:15:46Z
    by: agent-S-0061
  - to: done
    at: 2026-11-29T07:24:22Z
    by: agent-S-0061
stream: S-0061
tags: [keep, kluster]
touches: [design/issues/I-0056-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md, design/issues/summary.md]
after: [T-0264, T-0265]
usage:
  source: log
  seconds: 516
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 67
      output: 15508
      cache_read: 6943081
      cache_write: 89769
      cost: 2.3551
---
# T-0266 Golden-path step 4c passes on a fresh kluster deploy of S-0061 and its rerun, then I-0056 is closed

## Work

Show on the cluster that the stall is gone. It waits for T-0264 and T-0265: the deploy must carry the warm-up and the slow-request log, so a stall that remains names its route.

Deploy the story's branch with `flai kluster deploy S-0061 --job` (or the MCP tool `kluster_deploy`) and run its checks with `flai checks run S-0061 --job` (`kluster_checks`), twice. Step 4c sets the tenant's Stripe key, keep restarts under signet's lock, and the next `checkout.session.completed` must answer through portcullis. Read keep's log from each run: the warm-up line, a `request completed` for the webhook, and no `slow request` line. Quote the step 4c lines and keep's lines in the narrative.

When step 4c still fails, do not close the issue: record the run with `flai issue bump I-0056` and the new `slow request` line, and ask on a thread on the story.

Then close the issue: `flai issue close I-0056 --reason "<what fixed it>"`, naming the warm-up and the spec, which updates `design/issues/summary.md`.

## Done when

- Two kluster check runs of S-0061 pass step 4c, with keep's webhook request completed in each, quoted in the narrative.
- I-0056 is closed with a reason naming the fix, and `design/issues/summary.md` shows it closed.

## Notes
