---
id: T-0430
type: task
nature: feature
title: Deploy and check s-0083 to show portcullis restarting under the lock, then close I-0061 and I-0078
status: done
parent: S-0083
owner: alex
created: 2026-12-07T21:35:20Z
updated: 2026-12-07T22:02:19Z
transitions:
  - to: ready
    at: 2026-12-07T21:35:26Z
    by: agent-S-0083
  - to: in-progress
    at: 2026-12-07T21:35:27Z
    by: agent-S-0083
  - to: done
    at: 2026-12-07T22:02:19Z
    by: agent-S-0083
stream: S-0083
tags: []
touches: [design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md, design/issues/I-0078-signet-client-0-6-0-s-acquire-lock-deadlocks-against-signet-it-awaits-the.md, design/issues/summary.md]
after: [T-0391]
usage:
  source: log
  seconds: 1612
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 103
      output: 11401
      cache_read: 5864672
      cache_write: 76536
      cost: 2.0137
---

# T-0430 Deploy and check s-0083 to show portcullis restarting under the lock, then close I-0061 and I-0078

## Work

## Done when

## Notes
