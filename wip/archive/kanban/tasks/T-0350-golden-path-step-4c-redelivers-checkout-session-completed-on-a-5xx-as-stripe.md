---
id: T-0350
type: task
nature: remediation
title: Golden-path step 4c redelivers checkout.session.completed on a 5xx as Stripe does, and fails only when no redelivery grants tower the role
status: done
parent: S-0076
owner: bytepunx
created: 2026-12-04T22:53:09Z
updated: 2026-12-06T07:33:10Z
transitions:
  - to: ready
    at: 2026-12-06T07:28:36Z
    by: agent-S-0076
  - to: in-progress
    at: 2026-12-06T07:28:36Z
    by: agent-S-0076
  - to: done
    at: 2026-12-06T07:33:10Z
    by: agent-S-0076
stream: S-0076
tags: [integration, testing, billing]
touches: [integration/scripts/scenario-golden-path.sh]
after: [T-0345]
usage:
  source: log
  seconds: 274
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 23
      output: 4750
      cache_read: 2108424
      cache_write: 42464
      cost: 0.8441
---
# T-0350 Golden-path step 4c redelivers checkout.session.completed on a 5xx as Stripe does, and fails only when no redelivery grants tower the role

## Work

This task waits for T-0345, because the scenario redelivers only if T-0345's thread chose it. If the answer leaves the scenario's single delivery as it is, cancel this task and give the answer as the reason.

In `integration/scripts/scenario-golden-path.sh` step 4c, the `deliver_stripe_event` call for `checkout.session.completed` posts once, and the step records a `fail` on any answer but 200. Stripe redelivers an event its endpoint answered with a 5xx, and keep's contract rests on that (`keep/src/lib/bounded-handle.ts`). So when the first answer is a 5xx, log it with its body and redeliver the same payload. Use a small fixed number of tries and a short wait, which the thread settles. Pass only when a delivery answers 200, not `duplicate`, and tower holds the role within `UPGRADE_ROLE_WAIT_SECONDS`. Fail as today when every try answers non-200.

Keep the event id derived from the checkout session, so each redelivery is the same event to keep. Leave the `customer.subscription.deleted` delivery as it is unless the thread says otherwise.

## Done when

- Step 4c redelivers `checkout.session.completed` after a 5xx, logs each 5xx it saw, and passes only on a 200 followed by tower holding the role.
- A run where every try fails still records the step's `fail`.
- `bash -n integration/scripts/scenario-golden-path.sh` and the project's shell lint pass.

## Notes
