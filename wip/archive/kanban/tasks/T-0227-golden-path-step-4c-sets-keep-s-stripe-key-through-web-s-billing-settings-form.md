---
id: T-0227
type: task
nature: remediation
title: Golden-path step 4c sets keep's Stripe key through web's billing settings form again, and the deploy stops seeding it
status: done
parent: S-0052
owner: bytepunx
created: 2026-11-28T03:28:50Z
updated: 2026-11-28T04:16:19Z
transitions:
  - to: ready
    at: 2026-11-28T04:10:54Z
    by: agent-S-0052
  - to: in-progress
    at: 2026-11-28T04:10:54Z
    by: agent-S-0052
  - to: done
    at: 2026-11-28T04:16:19Z
    by: agent-S-0052
stream: S-0052
tags: [integration]
touches: [integration/scripts/scenario-golden-path.sh, integration/scripts/lib-secrets.sh, integration/README.md]
usage:
  source: log
  seconds: 325
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 45
      output: 9969
      cache_read: 3130591
      cache_write: 68659
      cost: 1.3175
---
# T-0227 Golden-path step 4c sets keep's Stripe key through web's billing settings form again, and the deploy stops seeding it

## Work

- In `integration/scripts/scenario-golden-path.sh` step 4c, put back the post of the Stripe test key to web's `/billing/stripe-config` form, as acme's first admin, through portcullis with the browser's Origin. S-0007 removed it in commit 0d185641; the post as commit 7156bb3c wrote it is the starting point. After the post, wait for keep's restart on its bundle change, as the step's other restart waits do, before the plan mapping and checkout. Drop the log line and comment that say the key comes from the deploy.
- In `integration/scripts/lib-secrets.sh`, remove the `case` that puts `STRIPE_LIVE_TEST_SECRET_KEY` in place of keep's placeholder `stripe-secret-key-acme`, and its comment. Keep the placeholder.
- In `integration/README.md`, rewrite the step 4c table row "Keep's Stripe key" and the paragraph on `STRIPE_LIVE_TEST_SECRET_KEY`: only the scenario needs the key exported, and the deploy no longer reads it.
- Waits for nothing in its writing: it changes no file the keep fix changes. Its proof on a kluster namespace needs the keep fix, and that run is the next task's.

## Done when

- Step 4c posts the key through `/billing/stripe-config`, checks that web answers with success, and waits for keep's restart.
- `lib-secrets.sh` no longer reads `STRIPE_LIVE_TEST_SECRET_KEY`.
- `integration/README.md` says how the key reaches keep as the scripts now do.
- `flai test` on the changed paths passes.

## Notes
