---
id: T-0261
type: task
nature: remediation
title: Tower's invite story says an invite is accepted only after its grants are written, so a failed grant can be redeemed again
status: done
parent: S-0060
owner: bytepunx
created: 2026-11-28T22:02:54Z
updated: 2026-11-28T22:12:58Z
transitions:
  - to: ready
    at: 2026-11-28T22:12:43Z
    by: agent-S-0060
  - to: in-progress
    at: 2026-11-28T22:12:43Z
    by: agent-S-0060
  - to: done
    at: 2026-11-28T22:12:58Z
    by: agent-S-0060
stream: S-0060
tags: [tower, invites, docs]
touches: [design/stories/tower/007-invites-and-invite-codes.md]
after: [T-0260]
usage:
  source: log
  seconds: 15
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 196
      cache_read: 138423
      cache_write: 1501
      cost: 0.0432
---
# T-0261 Tower's invite story says an invite is accepted only after its grants are written, so a failed grant can be redeemed again

## Work

- In `design/stories/tower/007-invites-and-invite-codes.md`, under "`invite` redemption", rewrite the "On success" item to give the order T-0260 builds:
  - Append `roles` to `grantedRoles` and `permissions`, and create the organization membership.
  - Set `status: "accepted"` last.
- Say why in one sentence: a grant that fails leaves the invite `pending`, so the next login redeems it again, and grants already written are not duplicated. Cite I-0054.
- Bump the document's `updated` date.

This task waits for T-0260, so that it records the order the code took.

## Done when

- The story's "On success" item gives the order and its reason, as T-0260's code does
- `flai check --strict` and the markdown lint pass

## Notes
