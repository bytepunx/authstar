---
id: T-0503
type: task
nature: research
title: Confirm in a kluster namespace that an in-place redeploy, not step 6b, makes the second admin account
status: done
parent: S-0122
owner: bytepunx
created: 2026-12-16T03:02:32Z
updated: 2026-12-17T10:35:36Z
transitions:
  - to: ready
    at: 2026-12-17T10:35:15Z
    by: agent-S-0122
  - to: in-progress
    at: 2026-12-17T10:35:15Z
    by: agent-S-0122
  - to: done
    at: 2026-12-17T10:35:36Z
    by: agent-S-0122
stream: S-0122
tags: [integration, kluster]
touches: [design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/summary.md]
usage:
  source: log
  seconds: 21
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 813
      cache_read: 287547
      cache_write: 4791
      cost: 0.1094
---
# T-0503 Confirm in a kluster namespace that an in-place redeploy, not step 6b, makes the second admin account

## Work

The planner's hypothesis, from the code, not yet seen live:

- On a namespace's first deploy, the chart hook writes `portcullis/tenant-acme-identity-hash-key-1` with the namespace's kept value from `signet-secrets.json` (`scripts/kluster-signet-push.mjs`, listed in `integration/scripts/lib-secrets.sh`).
- The golden path's provisioning call then pushes a random key over it, once, while the tenant's `secretsProvisioned` is false (`tower/src/routes/provisioning.ts`). portcullis restarts under the random key, and the admin's identity is hashed with it.
- An in-place redeploy runs the hook again, which writes the kept value back. Provisioning is skipped, since the tenant is provisioned already. portcullis restarts under the kept value, so none of the hashes it sends to tower (`tower/src/routes/identities.ts`) match, and tower makes a new account.
- Step 6b's rotation only appends a generation, so it is not the cause. Every instance in I-0092 had a redeploy in front of its second run.

Test it in the story's namespace with `flai kluster deploy` and `flai checks run`:

1. Deploy, and run the golden path once.
2. Deploy again in place, with no change, and run it again.
3. List the accounts for `admin@example.com` through tower's operator API, as I-0092's first instance did.

If the deploy can be told to skip step 6b, run the two runs without it too, so that the rotation is ruled in or out. Record the finding as an instance of I-0092 with `flai issue bump`, naming the checks logs.

If the finding contradicts the hypothesis, stop. Ask on the plan's thread on S-0122 before the later tasks are worked, because they build on it.

This task waits for nothing.

## Done when

- I-0092 has an instance saying whether an in-place redeploy alone makes the second account, and whether step 6b matters, with the checks logs it rests on.
- The story's narrative names the cause the later tasks fix.

## Notes
