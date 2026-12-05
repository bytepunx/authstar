---
id: T-0347
type: task
nature: remediation
title: keep/TESTING.md and keep's story 002 describe the webhook's whole-request deadline and the Stripe client's timeout
status: backlog
parent: S-0075
owner: bytepunx
created: 2026-12-04T22:53:00Z
updated: 2026-12-04T22:53:00Z
transitions: []
stream: S-0075
tags: [keep, docs]
touches: [keep/TESTING.md, design/stories/keep/002-stripe-webhook-handling.md]
after: [T-0343, T-0346]
---
# T-0347 keep/TESTING.md and keep's story 002 describe the webhook's whole-request deadline and the Stripe client's timeout

## Work

Describe what was built, so the documents stay true.

- `design/stories/keep/002-stripe-webhook-handling.md`: state that the webhook answers 500 within its whole-request deadline, logging the pending step, beside S-0061's per-call bound. State that keep's Stripe calls give up after 10 s. Bump its `updated`.
- `keep/TESTING.md`: in the webhook specs section, describe the new `webhook-hung-call.spec.ts` cases, `webhook-deadline.spec.ts`, and `stripe-client.spec.ts`.

This task waits for T-0343 and T-0346 because it describes what they built, as built.

## Done when

- Both documents describe the deadline, its default, the logged pending step, and the Stripe timeout.
- The markdown lint and `flai check --strict` pass.

## Notes
