---
id: T-0343
type: task
nature: remediation
title: Keep's Stripe client gives up on a Stripe API call after 10 s instead of the SDK's 80 s
status: done
parent: S-0075
owner: bytepunx
created: 2026-12-04T22:52:45Z
updated: 2026-12-05T20:07:41Z
transitions:
  - to: ready
    at: 2026-12-05T20:03:18Z
    by: agent-S-0075
  - to: in-progress
    at: 2026-12-05T20:03:18Z
    by: agent-S-0075
  - to: done
    at: 2026-12-05T20:07:41Z
    by: agent-S-0075
stream: S-0075
tags: [keep]
touches: [keep/src/lib/stripe-client.ts, keep/spec/behavior/stripe-client.spec.ts]
usage:
  source: log
  seconds: 258
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 33
      output: 222
      cache_read: 1890935
      cache_write: 21689
      cost: 0.7457
---
# T-0343 Keep's Stripe client gives up on a Stripe API call after 10 s instead of the SDK's 80 s

## Work

`keep/src/lib/stripe-client.ts` builds each client with `new Stripe(apiKey)` and no options. The SDK then waits up to 80 s for a Stripe call. On the webhook path that one call can outlast portcullis's 30 s client timeout on its own.

Give the client a `timeout` of 10 s, and name it as a constant. Keep the SDK's network retries as they are, unless a retry could push one call past the webhook's deadline. Then set `maxNetworkRetries` so the total stays under it, and say why in the narrative.

Add `keep/spec/behavior/stripe-client.spec.ts`. It shows that a client the module builds gives up on a call that never answers, within the timeout, using a local server that holds the request open.

This task waits for none. It shares no file with T-0341, so the two can run together.

## Done when

- Keep's Stripe clients are built with a 10 s timeout.
- `stripe-client.spec.ts` shows a call to an unresponsive Stripe endpoint failing within the timeout, and `flai test` on the changed paths passes.

## Notes
